import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomBytes } from "node:crypto";
import { VaultService, type Device } from "../src/domain/vault";
import { sqlite, type Connection } from "../src/storage/sqlite";
import { examples } from "../src/demo/fixtures";
import { encode, decode, derive, unwrap } from "../src/domain/crypto";

const password = "fictional passphrase for tests";
function harness(t: import("node:test").TestContext, go = true) {
  const folder = mkdtempSync(join(tmpdir(), "fold-test-"));
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  const keys = new Map<string, Uint8Array>();
  const device: Device = {
    ...sqlite(
      go,
      async (file) => {
        const db = new DatabaseSync(join(folder, file));
        return {
          closeAsync: async () => db.close(),
          execAsync: async (sql: string) => db.exec(sql),
          getFirstAsync: async (sql: string) => db.prepare(sql).get() ?? null,
          getAllAsync: async (sql: string) => db.prepare(sql).all(),
          runAsync: async (sql: string, ...values: string[]) =>
            db.prepare(sql).run(...values),
        } as unknown as Connection;
      },
      async (file) => rmSync(join(folder, file)),
    ),
    random: (n) => new Uint8Array(randomBytes(n)),
    async enroll(id, key) {
      keys.set(id, key.slice());
    },
    async recover(id) {
      const key = keys.get(id);
      if (!key) throw Error();
      return key.slice();
    },
    async revoke(id) {
      keys.delete(id);
    },
  };
  return { folder, device, keys, service: new VaultService(device) };
}
test("v1 adapters receive exact UTF-8 and salt bytes and clear password buffers", async (t) => {
  const { device, service } = harness(t);
  const phrase = "  नमुना profile 🗝️  ";
  const p = await service.create("Sample", phrase, false);
  service.lock();
  const [header] = await service.list();
  let input: Uint8Array | undefined;
  device.deriveV1 = async (bytes, salt) => {
    input = bytes;
    assert.deepEqual(bytes, new TextEncoder().encode(phrase));
    assert.equal(Buffer.from(salt).toString("hex"), header.salt);
    return derive(phrase, header.salt);
  };
  assert.equal((await service.unlock(p.id, phrase)).id, p.id);
  assert.ok(input?.every((byte) => byte === 0));
  service.lock();
  device.deriveV1 = async (bytes) => {
    input = bytes;
    return new Uint8Array(31);
  };
  await assert.rejects(service.unlock(p.id, phrase), /Invalid native/);
  assert.ok(input?.every((byte) => byte === 0));
  assert.equal((await service.list())[0].failures, 0);
});
test("shorter passwords are only allowed when creating fictional test profiles", async (t) => {
  const { device, service } = harness(t);
  const preview = new VaultService(device, "fictional-test");
  const sample = "DemoOnly";
  await assert.rejects(
    service.create("Normal", sample, false),
    /15 characters/,
  );
  await assert.rejects(
    preview.create("Short", sample.slice(1), false),
    /8 characters/,
  );
  const p = await preview.create("Practice", sample, false);
  preview.lock();
  assert.equal((await service.unlock(p.id, sample)).id, p.id);
});
test("only a confirmed locked Expo Go profile can be removed", async (t) => {
  const { service, folder, keys, device } = harness(t);
  const a = await service.create("First", password, false);
  await service.biometrics(true);
  await assert.rejects(service.deleteTestVault(a.id, a.name));
  service.lock();
  const b = await service.create("Second", password, true);
  await service.biometrics(true);
  service.lock();
  await assert.rejects(service.deleteTestVault(a.id, b.name));
  await assert.rejects(service.deleteTestVault("../invalid", a.name));
  assert.ok(keys.has(a.id));
  await service.deleteTestVault(a.id, a.name);
  assert.equal(keys.has(a.id), false);
  assert.equal(
    readdirSync(folder).some((file) => file.includes(a.id)),
    false,
  );
  const reopened = new VaultService(device);
  assert.deepEqual(
    (await reopened.list()).map((h) => h.id),
    [b.id],
  );
  assert.equal((await reopened.unlock(b.id, null)).id, b.id);
  assert.equal(harness(t, false).device.deleteTestVault, undefined);
});
test("an interrupted test deletion leaves a listing for retry", async (t) => {
  const { service, device } = harness(t);
  const a = await service.create("Retry", password, false);
  service.lock();
  const remove = device.deleteTestVault;
  device.deleteTestVault = async () => {
    throw new Error("Busy");
  };
  await assert.rejects(service.deleteTestVault(a.id, a.name));
  assert.equal((await service.list()).length, 1);
  device.deleteTestVault = remove;
  await service.deleteTestVault(a.id, a.name);
  assert.equal((await service.list()).length, 0);
});
test("encrypted saves survive reopen and cover names, fields and Unicode", async (t) => {
  const { service, folder, device } = harness(t);
  const p = await service.create("Test", password, true);
  p.items = examples()[0].items;
  p.items[0].fields[0].value = "परीक्षण ㊗️";
  await service.save(p);
  service.lock();
  await assert.rejects(service.save(p));
  const files = readdirSync(folder);
  assert.equal(files.length, 2);
  for (const file of files) {
    const raw = readFileSync(join(folder, file));
    for (const text of [
      password,
      "MeroShare",
      "परीक्षण",
      "routerDemo",
      "4242 4242 4242",
      "aarav@example.com",
    ])
      assert.ok(!raw.includes(text));
  }
  assert.deepEqual(await new VaultService(device).unlock(p.id, password), p);
});
test("native vault refuses a SQLite engine without SQLCipher", async (t) => {
  const { service } = harness(t, false);
  await assert.rejects(
    service.create("Test", password, false),
    /Missing SQLCipher/,
  );
  assert.deepEqual(await service.list(), []);
});
test("five failures persist a per-profile delay across restarts", async (t) => {
  const { service, device } = harness(t);
  const p = await service.create("One", password, false);
  service.lock();
  for (let i = 0; i < 5; i++)
    await assert.rejects(
      service.unlock(p.id, "bad"),
      /Could not unlock|Five failed/,
    );
  const [h] = await device.list();
  assert.ok(h.until > Date.now());
  await assert.rejects(new VaultService(device).unlock(p.id, password), /Wait/);
  await device.put({ ...h, until: Date.now() - 1 }, false);
  await service.unlock(p.id, password);
  assert.equal((await service.list())[0].until, 0);
});
test("biometric adapter is opt-in and master password survives lost enrollment", async (t) => {
  const { service, keys } = harness(t);
  const p = await service.create("One", password, false);
  service.lock();
  await assert.rejects(service.unlock(p.id, null));
  await service.unlock(p.id, password);
  await service.biometrics(true);
  service.lock();
  assert.deepEqual(await service.unlock(p.id, null), p);
  service.lock();
  keys.clear();
  await assert.rejects(service.unlock(p.id, null), /master password/);
  await service.unlock(p.id, password);
  await service.biometrics(false);
  assert.equal((await service.list())[0].biometric, false);
});
test("tampering, swapping profiles and stale keys never yield a session", async (t) => {
  const { service, device } = harness(t);
  const a = await service.create("One", password, false);
  service.lock();
  const b = await service.create("Two", password, true);
  await assert.rejects(service.save(a));
  service.lock();
  const [ha, hb] = await device.list();
  const kek = await derive(password, ha.salt);
  const key = unwrap(kek, ha);
  const box = encode(device.random, key, a);
  assert.notEqual(box, encode(device.random, key, a));
  assert.throws(() => decode(key, hb, box));
  assert.throws(() =>
    decode(key, ha, (box[0] === "0" ? "1" : "0") + box.slice(1)),
  );
  assert.throws(() => unwrap(kek, { ...ha, name: "Changed" }));
  const read = device.read;
  device.read = async (_id, k) => read(b.id, k);
  await assert.rejects(service.unlock(a.id, password));
  await assert.rejects(service.save(a));
});
test("a lock racing with authentication cancels the pending session", async (t) => {
  const { service, device } = harness(t);
  const p = await service.create("One", password, false);
  service.lock();
  const read = device.read;
  device.read = async (id, key) => {
    const box = await read(id, key);
    service.lock();
    return box;
  };
  await assert.rejects(service.unlock(p.id, password), /Unlock again/);
  await assert.rejects(service.save(p));
});
