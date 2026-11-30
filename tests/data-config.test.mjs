import test from "node:test";
import assert from "node:assert/strict";
import {
  createDataAccess
} from "../web/js/data.js";

test("all Firestore reads fail with a configuration error before loading the SDK", async () => {
  const access = createDataAccess(false, async () => {
    assert.fail("Firestore SDK loader must not run when configuration is missing");
  });
  const loaders = [
    access.loadGroups,
    access.loadAliases,
    access.loadIdentifiers,
    access.loadAliasIdentifierLinks,
    access.loadAuditEvents
  ];
  for (const load of loaders) {
    await assert.rejects(
      load(),
      (error) => error.code === "firebase/not-configured" && /Firebase ще не налаштовано/.test(error.message)
    );
  }
});
