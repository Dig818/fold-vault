import test from "node:test";
import assert from "node:assert/strict";
import {
  createCopy,
  copyTarget,
  type CopyNotice,
  type CopyResult,
} from "../src/copy";
import { mainField, type Entry } from "../src/domain/model";

function fixture(write?: (text: string) => Promise<CopyResult>) {
  const entry: Entry = {
    id: "item",
    type: "Custom",
    title: "Example",
    pinned: false,
    fields: [
      { kind: "text", label: "Account", value: "Example" },
      { kind: "secret", label: "Code", value: "fictional first" },
      { kind: "text", label: "Note", value: "" },
      { kind: "secret", label: "Code", value: " \tनमूना\u200d🔏e\u0301\n  " },
    ],
  };
  const foreign: Entry = {
    ...entry,
    fields: entry.fields.map((f) => ({ ...f })),
  };
  const state = {
    locked: false,
    active: "a",
    page: "Detail",
    entry: "item",
    revision: 1,
    limit: 30,
    profiles: [
      { id: "a", name: "One", simple: false, items: [entry] },
      { id: "b", name: "Two", simple: false, items: [foreign] },
    ],
  };
  const calls: string[] = [];
  const notices: CopyNotice[] = [];
  const copy = createCopy(
    () => state,
    (n) => {
      if (n) notices.push(n);
    },
    async (value) => {
      calls.push(value);
      return write ? write(value) : "copied";
    },
  );
  return { state, entry, foreign, copy, calls, notices };
}
test("filtered duplicate labels preserve exact field, whitespace, formatting and Unicode", async () => {
  const { entry, copy, calls, notices } = fixture();
  const [one, two] = entry.fields.filter((f) => f.kind === "secret");
  assert.equal(mainField(entry), one);
  assert.equal(copyTarget(entry, one), "Code 1");
  assert.equal(copyTarget(entry, two), "Code 2");
  await copy(entry, two);
  assert.deepEqual(calls, [two.value]);
  assert.equal(notices[0].result, "copied");
  assert.deepEqual(Object.keys(notices[0]).sort(), ["end", "result"]);
});
test("locked, missing, empty, stale and foreign handles do not write", async () => {
  const { entry, foreign, copy, state, calls } = fixture();
  const f = mainField(entry);
  await copy(foreign, mainField(foreign));
  await copy(entry, mainField(foreign));
  await copy(entry, entry.fields[2]);
  await copy(entry, entry.fields[99]);
  await copy(entry, { ...f });
  state.locked = true;
  await copy(entry, f);
  state.locked = false;
  state.entry = "other";
  await copy(entry, f);
  state.entry = entry.id;
  state.profiles[0].items = [{ ...entry }];
  await copy(entry, f);
  assert.deepEqual(calls, []);
});
test("failure, rejection and unsupported runtime never report success", async () => {
  for (const result of ["failed", "throw", "unsupported"] as const) {
    const { entry, copy, notices } = fixture(async () => {
      if (result === "throw") throw new Error("fixture");
      return result;
    });
    await copy(entry, mainField(entry));
    assert.deepEqual(
      notices.map((n) => n.result),
      [result === "throw" ? "failed" : result],
    );
  }
});
function pending() {
  let finish!: (value: CopyResult) => void;
  const waiting = new Promise<CopyResult>((r) => {
    finish = r;
  });
  return { ...fixture(() => waiting), finish };
}
for (const action of ["lock", "switch", "navigate", "return"]) {
  test(action + " discards queued writes and late feedback", async () => {
    const { entry, copy, state, finish, calls, notices } = pending();
    const first = copy(entry, mainField(entry));
    await Promise.resolve();
    assert.equal(calls.length, 1);
    assert.equal(notices.length, 0);
    const next = copy(entry, entry.fields[3]);
    if (action === "lock") state.locked = true;
    if (action === "switch") state.active = "b";
    if (action === "navigate") state.page = "Vault";
    if (action === "return") state.revision++;
    finish("copied");
    await Promise.all([first, next]);
    assert.equal(calls.length, 1);
    assert.equal(notices.length, 0);
  });
  test(action + " suppresses completion without a newer request", async () => {
    const { entry, copy, state, finish, notices } = pending();
    const first = copy(entry, mainField(entry));
    await Promise.resolve();
    if (action === "lock") state.locked = true;
    if (action === "switch") state.active = "b";
    if (action === "navigate") state.page = "Vault";
    if (action === "return") state.revision++;
    finish("failed");
    await first;
    assert.equal(notices.length, 0);
  });
}
test("serialize writes, skip superseded work and report only the newest result", async () => {
  let release!: () => void;
  const gate = new Promise<void>((r) => {
    release = r;
  });
  const { entry, copy, calls, notices } = fixture(async (value) => {
    if (value === "fictional first") {
      await gate;
      return "failed";
    }
    return "copied";
  });
  const first = copy(entry, mainField(entry));
  await Promise.resolve();
  const middle = copy(entry, entry.fields[0]);
  const last = copy(entry, entry.fields[3]);
  await Promise.resolve();
  assert.deepEqual(calls, ["fictional first"]);
  release();
  await Promise.all([first, middle, last]);
  assert.deepEqual(calls, ["fictional first", entry.fields[3].value]);
  assert.deepEqual(
    notices.map((n) => n.result),
    ["copied"],
  );
});
