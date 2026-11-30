import assert from "node:assert/strict";
import test from "node:test";
import {
  createAliasIdentifierLinkId,
  createIdentifierDocumentId
} from "../web/js/data.js";

test("identifier document IDs are deterministic and preserve exact string distinctions", async () => {
  const leadingZeroValue = await createIdentifierDocumentId("00101");
  assert.equal(leadingZeroValue, await createIdentifierDocumentId("00101"));
  assert.notEqual(leadingZeroValue, await createIdentifierDocumentId("101"));
  assert.notEqual(leadingZeroValue, await createIdentifierDocumentId(" 00101 "));
  assert.match(leadingZeroValue, /^[a-f0-9]{64}$/);
});

test("alias-identifier link IDs are deterministic and scoped to both records", async () => {
  const identifierId = await createIdentifierDocumentId("shared-value");
  const firstLinkId = await createAliasIdentifierLinkId("alias-one", identifierId);
  assert.equal(firstLinkId, await createAliasIdentifierLinkId("alias-one", identifierId));
  assert.notEqual(firstLinkId, await createAliasIdentifierLinkId("alias-two", identifierId));
  assert.notEqual(firstLinkId, await createAliasIdentifierLinkId("alias-one", "other-id"));
});
