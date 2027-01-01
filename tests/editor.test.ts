import test from "node:test";
import assert from "node:assert/strict";
import {
  blank,
  templates,
  mainField,
  type Template,
} from "../src/domain/model";
import {
  fieldGroups,
  newDraft,
  serviceFor,
  services,
} from "../src/domain/services";
import { current, useVault } from "../src/store";

test("service shortcuts only prefill the title and an existing template", () => {
  for (const choice of services) {
    assert.equal(serviceFor(" " + choice.name.toUpperCase() + " "), choice);
    const draft = newDraft(choice.type, choice.name);
    assert.deepEqual(draft.fields, blank(choice.type));
    assert.equal(draft.title, choice.name);
    assert.equal(
      draft.fields.find((f) => f.label === "Password")?.kind,
      "secret",
    );
  }
  assert.equal(serviceFor("Google.example.invalid"), undefined);
  assert.equal(serviceFor("Personal service"), undefined);
});

test("every field has one editor position and filled optional fields reopen in view", () => {
  for (const type of Object.keys(templates) as Template[]) {
    const fields = blank(type);
    const { main, extra } = fieldGroups(type, fields);
    assert.deepEqual(
      [...main, ...extra].sort((a, b) => a - b),
      fields.map((_, i) => i),
    );
    for (const i of extra) fields[i].value = "Example";
    assert.equal(fieldGroups(type, fields).extra.length, 0);
  }
  const login = newDraft("Login", "Library");
  assert.deepEqual(fieldGroups(login.type, login.fields), {
    main: [1, 0],
    extra: [2, 3],
  });
  login.fields[0].value = " test 🗝 ";
  assert.equal(mainField(login), login.fields[0]);
});

test("custom entries keep duplicate labels, types and exact values across edits", () => {
  const get = useVault.getState;
  useVault.setState(useVault.getInitialState(), true);
  get().unlock();
  get().open("Editor");
  const draft = newDraft("Custom", "Fixture");
  draft.fields = [
    { label: "Code", kind: "secret", value: " first " },
    { label: "Code", kind: "secret", value: "second" },
    { label: "Memo", kind: "note", value: "a\nb" },
  ];
  assert.equal(get().save(draft), true);
  const id = get().entry!;
  const saved = current(get()).items.find((item) => item.id === id)!;
  get().open("Editor", id);
  assert.equal(get().save({ ...saved, title: "Edited fixture" }), true);
  assert.deepEqual(
    current(get()).items.find((item) => item.id === id)?.fields,
    draft.fields,
  );
  get().switchTo("p2");
  assert.equal(
    current(get()).items.some((item) => item.id === id),
    false,
  );
});
