import test from "node:test";
import assert from "node:assert/strict";
import {
  assertUniqueAliasName,
  assertUniqueGroupName,
  normalizeName,
  validateName
} from "../web/js/validation.mjs";

test("trims display names and normalizes case for comparisons", () => {
  assert.equal(validateName("  Alpha  ", "Group"), "Alpha");
  assert.equal(normalizeName(" ALPHA "), "alpha");
});

test("rejects empty or whitespace-only names", () => {
  assert.throws(() => validateName("   ", "Alias"), { code: "data/empty-name" });
  assert.throws(() => validateName(null, "Group"), { code: "data/empty-name" });
});

test("group name uniqueness ignores case and surrounding whitespace", () => {
  const groups = [{ id: "one", name: "Operations" }];
  assert.throws(
    () => assertUniqueGroupName(" operations ", groups),
    { code: "data/duplicate-group-name" }
  );
  assert.doesNotThrow(() => assertUniqueGroupName("Operations", groups, "one"));
});

test("alias name uniqueness is scoped to its group", () => {
  const aliases = [
    { id: "one", name: "Falcon", groupId: "group-a" },
    { id: "two", name: "Falcon", groupId: "group-b" }
  ];
  assert.throws(
    () => assertUniqueAliasName(" falcon ", aliases, "group-a"),
    { code: "data/duplicate-alias-name" }
  );
  assert.doesNotThrow(() => assertUniqueAliasName("falcon", aliases, "group-c"));
  assert.doesNotThrow(() => assertUniqueAliasName("Falcon", aliases, "group-a", "one"));
});
