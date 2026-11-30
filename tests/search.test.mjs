import assert from "node:assert/strict";
import test from "node:test";
import { buildAliasViewResults, buildIdentifierViewResults } from "../web/js/search.mjs";

const data = {
  groups: [
    { id: "g-a", name: "Alpha Team" },
    { id: "g-b", name: "Beta Team" }
  ],
  aliases: [
    { id: "a-hawk", name: "Hawk", groupId: "g-a" },
    { id: "a-fox", name: "Fox", groupId: "g-a" },
    { id: "b-hawk", name: "Hawk", groupId: "g-b" }
  ],
  identifiers: [
    { id: "i-101", value: "00101" },
    { id: "i-z9", value: "Z-9" },
    { id: "i-b-only", value: "305" }
  ],
  links: [
    { id: "l-1", aliasId: "a-hawk", identifierId: "i-101" },
    { id: "l-2", aliasId: "a-hawk", identifierId: "i-z9" },
    { id: "l-3", aliasId: "a-fox", identifierId: "i-101" },
    { id: "l-4", aliasId: "b-hawk", identifierId: "i-101" },
    { id: "l-5", aliasId: "b-hawk", identifierId: "i-b-only" }
  ]
};

test("Alias → Identifiers searches identifiers and includes their parent aliases", () => {
  const results = buildAliasViewResults({ ...data, query: "101" });
  assert.deepEqual(results.map((group) => group.name), ["Alpha Team", "Beta Team"]);
  assert.deepEqual(results.flatMap((group) => group.aliases.map((alias) => alias.name)), ["Fox", "Hawk", "Hawk"]);
  assert.ok(results.every((group) => group.aliases.every((alias) => alias.identifiers.map((id) => id.value).join() === "00101")));
});

test("Alias → Identifiers group filter and alias search are case-insensitive", () => {
  const byGroup = buildAliasViewResults({ ...data, groupId: "g-a", query: "HAW" });
  assert.equal(byGroup.length, 1);
  assert.equal(byGroup[0].name, "Alpha Team");
  assert.equal(byGroup[0].aliases[0].name, "Hawk");
  assert.deepEqual(byGroup[0].aliases[0].identifiers.map((item) => item.value).sort(), ["00101", "Z-9"]);
});

test("Identifier → Aliases filters aliases by selected group and omits unlinked identifiers", () => {
  const results = buildIdentifierViewResults({ ...data, groupId: "g-a" });
  assert.deepEqual(results.map((identifier) => identifier.value), ["00101", "Z-9"]);
  assert.deepEqual(results[0].aliases.map((alias) => alias.name), ["Fox", "Hawk"]);
  assert.ok(results.every((identifier) => identifier.aliases.every((alias) => alias.groupId === "g-a")));
});

test("Identifier → Aliases alias and group searches include linked identifiers", () => {
  const byAlias = buildIdentifierViewResults({ ...data, query: "fOX" });
  assert.deepEqual(byAlias.map((identifier) => identifier.value), ["00101"]);
  assert.deepEqual(byAlias[0].aliases.map((alias) => alias.name), ["Fox"]);

  const byGroup = buildIdentifierViewResults({ ...data, query: "beta" });
  assert.deepEqual(byGroup.map((identifier) => identifier.value), ["00101", "305"]);
  assert.ok(byGroup.every((identifier) => identifier.aliases.every((alias) => alias.groupName === "Beta Team")));
});

test("search that matches no group, alias, or identifier returns no results", () => {
  assert.deepEqual(buildAliasViewResults({ ...data, query: "missing" }), []);
  assert.deepEqual(buildIdentifierViewResults({ ...data, query: "missing" }), []);
});
