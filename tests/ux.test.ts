import test from "node:test";
import assert from "node:assert/strict";
import { identifier, matches, mainField } from "../src/domain/model";
import {
  newDraft,
  detailGroups,
  fieldGroups,
  fieldTitle,
  fieldExample,
} from "../src/domain/services";

test("subtitles only use known nonsecret identifiers", () => {
  const entry = newDraft("Custom");
  entry.fields = [
    { label: "Email", kind: "secret", value: "fictional" },
    { label: "Username", kind: "note", value: "private note" },
    { label: "Other", kind: "text", value: "other text" },
  ];
  assert.equal(identifier(entry), "Custom");
  entry.fields.push({ label: "Username", kind: "text", value: "परीक्षण" });
  assert.equal(identifier(entry), "परीक्षण");
  assert.ok(matches(entry, "परीक्षण"));
  assert.ok(!matches(entry, "fictional"));
});

test("TMS keeps client and broker distinct without rewriting stored labels", () => {
  const entry = newDraft("Trading", "TMS 58");
  const { fields } = entry;
  fields[4].value = "58";
  fields[5].value = "00123456";
  fields[8].value = "name@example.com";
  const original = structuredClone(entry);
  assert.equal(identifier(entry), "Broker 58 · Client 00123456");
  assert.deepEqual(
    fieldGroups(entry.type, fields, entry.title).main,
    [4, 5, 0, 7, 8],
  );
  assert.deepEqual(
    detailGroups(entry).map((g) => g.indices),
    [[4, 5], [8]],
  );
  assert.equal(fieldTitle(entry, fields[4].label), "Broker number");
  assert.deepEqual(entry, original);
});

test("sign-in order retains exact password and PIN identity", () => {
  const entry = newDraft("Trading", "MeroShare");
  for (const i of [0, 1, 2, 6]) entry.fields[i].value = "demo";
  assert.deepEqual(detailGroups(entry)[0].indices, [6, 2, 0, 1]);
  assert.equal(mainField(entry), entry.fields[0]);
  assert.equal(fieldTitle(entry, "Password"), "Login password");
  assert.equal(fieldTitle(entry, "Transaction PIN"), "Transaction PIN");
  entry.fields[0].value = "";
  assert.equal(mainField(entry), entry.fields[1]);
});

test("wallet, generic and custom labels do not insert example values", () => {
  const entry = newDraft("Login", "eSewa");
  assert.equal(
    fieldTitle(entry, "Username or email"),
    "Mobile number or email",
  );
  assert.equal(fieldTitle(entry, "Password"), "Password");
  assert.equal(fieldTitle(newDraft("Custom", "eSewa"), "URL"), "URL");
  assert.equal(fieldTitle(entry, "URL"), "Website");
  assert.equal(fieldExample("URL"), "example.com");
  assert.ok(entry.fields.every((f) => !f.value));
});
