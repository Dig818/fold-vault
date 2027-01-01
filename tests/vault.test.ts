import test, { beforeEach } from "node:test";
import assert from "node:assert/strict";
import { useVault, current } from "../src/store";
import { mask, matches, identifier, blank } from "../src/domain/model";
const get = useVault.getState;
beforeEach(() => useVault.setState(useVault.getInitialState(), true));
test("locked previews cannot open detail, create profiles or back up", () => {
  get().open("Detail", "ms");
  assert.equal(get().page, "Unlock");
  assert.equal(get().addProfile("Other", false), false);
  get().backupDemo();
  assert.deepEqual(get().copies, {});
});
test("switch closes detail, clears feedback and prevents stale cross-profile routes", async () => {
  get().unlock();
  get().open("Detail", "ms");
  const entry = current(get()).items.find((e) => e.id === "ms")!;
  await get().copy(entry, entry.fields.find((f) => f.value)!);
  assert.equal(get().notice?.result, "demo");
  get().switchTo("p2");
  assert.equal(get().entry, undefined);
  assert.equal(get().notice, undefined);
  assert.ok(get().locked);
  get().unlock();
  get().open("Detail", "ms");
  assert.equal(get().page, "Vault");
  assert.ok(current(get()).simple);
});
test("names are trimmed, nonempty and unique ignoring case", () => {
  get().unlock();
  for (const n of ["   ", "MUM", " personal "])
    assert.equal(get().addProfile(n, true), false);
  assert.ok(get().addProfile(" Test ", true));
  assert.equal(current(get()).name, "Test");
  assert.equal(current(get()).items.length, 0);
  assert.ok(get().locked);
});
test("search excludes secrets and card numbers are masked", () => {
  const [ms, nv] = current(get()).items;
  assert.ok(matches(ms, "mrshr"));
  assert.ok(!matches(ms, ms.fields[0].value));
  assert.equal(identifier(nv), "•••• 4242");
  assert.equal(mask(nv.fields[0], nv.type), "•••• •••• •••• 4242");
});
test("custom secret labels cannot expose values on the list or in a mask", () => {
  const [sample] = current(get()).items;
  for (const label of ["BOID", "SSID", "Card number", "Client ID"]) {
    const field = { label, kind: "secret" as const, value: "1234567890123456" };
    const e = { ...sample, type: "Custom" as const, fields: [field] };
    assert.equal(identifier(e), "Custom");
    assert.equal(mask(field, e.type), "••••••••••");
  }
});
test("new entries stay in their own profile", () => {
  get().switchTo("p2");
  get().unlock();
  get().open("Editor");
  const fields = blank("Login");
  fields[0].value = "Demo only";
  assert.ok(
    get().save({
      title: "Practice",
      id: "",
      type: "Login",
      fields,
      pinned: false,
    }),
  );
  assert.ok(current(get()).items.some((i) => i.title === "Practice"));
  get().switchTo("p1");
  assert.ok(!current(get()).items.some((i) => i.title === "Practice"));
});
test("practice backup isolates snapshots and restore never overwrites originals", () => {
  get().unlock();
  get().open("Recovery");
  get().backupDemo();
  get().pin("ms");
  const original = current(get());
  assert.ok(get().restoreDemo());
  assert.equal(original, current(get()));
  const copy = get().profiles[2];
  assert.equal(copy.items[0].pinned, true);
  assert.equal(original.items[0].pinned, false);
  assert.notEqual(copy.items[0].fields, original.items[0].fields);
  get().switchTo("p2");
  get().unlock();
  get().open("Recovery");
  assert.ok(!get().restoreDemo());
});
test("offline demo does not request a cloud adapter", async () => {
  const app = await import("../app.json");
  assert.ok(
    app.expo.android.blockedPermissions.includes("android.permission.INTERNET"),
  );
  assert.equal(app.expo.updates.enabled, false);
});
