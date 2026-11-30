import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, beforeEach, test } from "node:test";
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment
} from "@firebase/rules-unit-testing";
import firebase from "firebase/compat/app";
import "firebase/compat/firestore";

const PROJECT_ID = "demo-analitycmanager";
let testEnvironment;
const timestamp = () => firebase.firestore.FieldValue.serverTimestamp();

function validGroup(name = "Operations") {
  return {
    name,
    createdAt: timestamp(),
    updatedAt: timestamp()
  };
}

function validAlias(name, groupId) {
  return {
    name,
    groupId,
    createdAt: timestamp(),
    updatedAt: timestamp()
  };
}

function signedInDb(userId = "moderator") {
  return testEnvironment.authenticatedContext(userId, { email: `${userId}@example.com` }).firestore();
}

function validAuditEvent(overrides = {}) {
  return {
    occurredAt: timestamp(),
    actorUid: "moderator",
    actorEmail: "moderator@example.com",
    entityType: "group",
    entityId: "group-audit",
    actionType: "created",
    previousValues: {},
    newValues: { name: "Операції" },
    relatedEntityIds: {},
    ...overrides
  };
}

async function seedGroup(groupId, name = "Operations") {
  await testEnvironment.withSecurityRulesDisabled(async (context) => {
    const savedAt = firebase.firestore.Timestamp.fromDate(new Date("2026-01-01T00:00:00Z"));
    await context.firestore().doc(`groups/${groupId}`).set({
      name,
      createdAt: savedAt,
      updatedAt: savedAt
    });
  });
}

before(async () => {
  testEnvironment = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: {
      rules: readFileSync(new URL("../firestore.rules", import.meta.url), "utf8")
    }
  });
});

beforeEach(async () => {
  await testEnvironment.clearFirestore();
});

after(async () => {
  await testEnvironment?.cleanup();
});

test("unauthenticated reads and writes are rejected", async () => {
  await seedGroup("existing-group");
  const db = testEnvironment.unauthenticatedContext().firestore();

  await assertFails(db.doc("groups/existing-group").get());
  await assertFails(db.collection("aliases").get());
  await assertFails(db.doc("groups/unauth-group").set(validGroup()));
  await assertFails(db.doc("aliases/unauth-alias").set(validAlias("No access", "existing-group")));
  await assertFails(db.doc("groups/existing-group").update({
    name: "Changed",
    updatedAt: timestamp()
  }));
  for (const collectionName of ["identifiers", "aliasIdentifierLinks"]) {
    await assertFails(db.doc(`${collectionName}/unauth-record`).get());
    await assertFails(db.doc(`${collectionName}/unauth-record`).set({ value: "blocked" }));
    await assertFails(db.doc(`${collectionName}/unauth-record`).delete());
  }
});

test("authenticated users can create, read, and rename valid groups", async () => {
  const db = signedInDb();
  const groupRef = db.doc("groups/valid-group");

  await assertSucceeds(groupRef.set(validGroup("Operations")));
  const created = await assertSucceeds(groupRef.get());
  assert.equal(created.data().name, "Operations");
  assert.ok(created.data().createdAt instanceof firebase.firestore.Timestamp);
  assert.ok(created.data().updatedAt instanceof firebase.firestore.Timestamp);

  await assertSucceeds(groupRef.update({
    name: "Field Operations",
    updatedAt: timestamp()
  }));
  assert.equal((await groupRef.get()).data().name, "Field Operations");
});

test("empty and whitespace-only group names are rejected", async () => {
  const db = signedInDb();
  for (const [index, name] of ["", "   ", "\t\n "].entries()) {
    await assertFails(db.doc(`groups/empty-${index}`).set(validGroup(name)));
  }
});

test("Unicode whitespace cannot form a name or surround a group name", async () => {
  const db = signedInDb();
  const whitespaceOnly = ["\u00A0", "\u2003", "\u3000", "\uFEFF"];

  for (const [index, name] of whitespaceOnly.entries()) {
    await assertFails(db.doc(`groups/unicode-empty-${index}`).set(validGroup(name)));
  }

  await assertFails(db.doc("groups/unicode-leading").set(validGroup("\u00A0Operations")));
  await assertFails(db.doc("groups/unicode-trailing").set(validGroup("Operations\u3000")));
  await assertSucceeds(db.doc("groups/internal-unicode-space").set(validGroup("Field\u2003Operations")));
});

test("unexpected document fields and invalid field types are rejected", async () => {
  const db = signedInDb();
  const extraField = validGroup();
  extraField.isAdmin = true;
  await assertFails(db.doc("groups/extra-field").set(extraField));

  const invalidNameType = validGroup();
  invalidNameType.name = 42;
  await assertFails(db.doc("groups/wrong-name-type").set(invalidNameType));

  await seedGroup("alias-parent");
  const aliasWithExtraField = validAlias("Falcon", "alias-parent");
  aliasWithExtraField.identifierIds = [];
  await assertFails(db.doc("aliases/extra-field-alias").set(aliasWithExtraField));
});

test("group creation rejects timestamps that are not server timestamps", async () => {
  const db = signedInDb();
  const stale = firebase.firestore.Timestamp.fromDate(new Date("2026-01-01T00:00:00Z"));
  await assertFails(db.doc("groups/stale-timestamps").set({
    name: "Operations",
    createdAt: stale,
    updatedAt: stale
  }));
});

test("group deletion is rejected", async () => {
  await seedGroup("undeletable-group");
  await assertFails(signedInDb().doc("groups/undeletable-group").delete());
});

test("valid aliases can be created and read only with an existing group", async () => {
  const db = signedInDb();
  await assertSucceeds(db.doc("groups/parent-group").set(validGroup()));

  const aliasRef = db.doc("aliases/valid-alias");
  await assertSucceeds(aliasRef.set(validAlias("Falcon", "parent-group")));
  const alias = await assertSucceeds(aliasRef.get());
  assert.equal(alias.data().name, "Falcon");
  assert.equal(alias.data().groupId, "parent-group");

  await assertFails(db.doc("aliases/missing-parent").set(validAlias("Orphan", "not-a-group")));
});

test("alias moves to another existing group are allowed", async () => {
  const db = signedInDb();
  await assertSucceeds(db.doc("groups/source-group").set(validGroup("Source")));
  await assertSucceeds(db.doc("groups/target-group").set(validGroup("Target")));
  const aliasRef = db.doc("aliases/movable-alias");
  await assertSucceeds(aliasRef.set(validAlias("Falcon", "source-group")));

  await assertSucceeds(aliasRef.update({
    name: "Falcon Updated",
    groupId: "target-group",
    updatedAt: timestamp()
  }));
  const moved = await aliasRef.get();
  assert.equal(moved.data().groupId, "target-group");
  assert.equal(moved.data().name, "Falcon Updated");
});

test("alias updates reject timestamps that are not server timestamps", async () => {
  await seedGroup("timestamp-parent");
  const db = signedInDb();
  const aliasRef = db.doc("aliases/timestamp-alias");
  await assertSucceeds(aliasRef.set(validAlias("Falcon", "timestamp-parent")));
  await assertFails(aliasRef.update({
    name: "Falcon Updated",
    updatedAt: firebase.firestore.Timestamp.fromDate(new Date("2026-01-01T00:00:00Z"))
  }));
});

test("alias deletion is rejected", async () => {
  await seedGroup("alias-parent");
  const db = signedInDb();
  const aliasRef = db.doc("aliases/undeletable-alias");
  await assertSucceeds(aliasRef.set(validAlias("Falcon", "alias-parent")));
  await assertFails(aliasRef.delete());
});

test("identifiers and links require valid schema and preserve shared identifier records", async () => {
  const db = signedInDb();
  await seedGroup("linked-group");
  await assertSucceeds(db.doc("aliases/linked-alias").set(validAlias("Falcon", "linked-group")));
  const identifierRef = db.doc("identifiers/shared-id");
  await assertSucceeds(identifierRef.set({
    value: "00101",
    createdAt: timestamp(),
    updatedAt: timestamp()
  }));
  assert.equal((await assertSucceeds(identifierRef.get())).data().value, "00101");
  await assertFails(identifierRef.update({ value: "changed", updatedAt: timestamp() }));
  await assertFails(identifierRef.delete());

  const linkRef = db.doc("aliasIdentifierLinks/alias-and-id");
  await assertSucceeds(linkRef.set({
    aliasId: "linked-alias",
    identifierId: "shared-id",
    createdAt: timestamp()
  }));
  assert.equal((await assertSucceeds(linkRef.get())).data().identifierId, "shared-id");
  await assertSucceeds(linkRef.delete());
  assert.equal((await assertSucceeds(identifierRef.get())).exists, true);
  await assertFails(db.doc("identifiers/empty-value").set({
    value: " \u00A0\u2003",
    createdAt: timestamp(),
    updatedAt: timestamp()
  }));
  await assertFails(db.doc("aliasIdentifierLinks/missing-id").set({
    aliasId: "linked-alias",
    identifierId: "missing-id",
    createdAt: timestamp()
  }));
  await assertFails(db.doc("aliasIdentifierLinks/extra-field").set({
    aliasId: "linked-alias",
    identifierId: "shared-id",
    createdAt: timestamp(),
    extra: true
  }));
});

test("identifier and relationship server timestamps are required", async () => {
  const db = signedInDb();
  await seedGroup("timestamp-link-group");
  await assertSucceeds(db.doc("aliases/timestamp-link-alias").set(validAlias("Falcon", "timestamp-link-group")));
  const stale = firebase.firestore.Timestamp.fromDate(new Date("2026-01-01T00:00:00Z"));
  await assertFails(db.doc("identifiers/stale-identifier").set({
    value: "0001",
    createdAt: stale,
    updatedAt: stale
  }));
  await assertSucceeds(db.doc("identifiers/timestamp-identifier").set({
    value: "0001",
    createdAt: timestamp(),
    updatedAt: timestamp()
  }));
  await assertFails(db.doc("aliasIdentifierLinks/stale-link").set({
    aliasId: "timestamp-link-alias",
    identifierId: "timestamp-identifier",
    createdAt: stale
  }));
});

test("new identifier and relationship can be created atomically", async () => {
  const db = signedInDb();
  await seedGroup("atomic-group");
  await assertSucceeds(db.doc("aliases/atomic-alias").set(validAlias("Falcon", "atomic-group")));

  const batch = db.batch();
  batch.set(db.doc("identifiers/atomic-identifier"), {
    value: "00042",
    createdAt: timestamp(),
    updatedAt: timestamp()
  });
  batch.set(db.doc("aliasIdentifierLinks/atomic-link"), {
    aliasId: "atomic-alias",
    identifierId: "atomic-identifier",
    createdAt: timestamp()
  });
  await assertSucceeds(batch.commit());
});

test("authenticated users can create and read valid audit events", async () => {
  const db = signedInDb();
  const eventRef = db.doc("auditEvents/group-created");
  await assertSucceeds(eventRef.set(validAuditEvent()));
  const event = await assertSucceeds(eventRef.get());
  assert.equal(event.data().actorUid, "moderator");
  assert.equal(event.data().entityType, "group");
  assert.ok(event.data().occurredAt instanceof firebase.firestore.Timestamp);
});

test("audit rules accept the event shapes emitted by current mutations", async () => {
  const db = signedInDb();
  const events = [
    validAuditEvent({ entityType: "alias", entityId: "alias-created", actionType: "created",
      newValues: { name: "Falcon", groupId: "group-a", groupName: "Operations" },
      relatedEntityIds: { groupId: "group-a" } }),
    validAuditEvent({ entityType: "alias", entityId: "alias-renamed", actionType: "renamed",
      previousValues: { name: "Eagle" }, newValues: { name: "Falcon" },
      relatedEntityIds: { groupId: "group-a" } }),
    validAuditEvent({ entityType: "alias", entityId: "alias-moved", actionType: "moved",
      previousValues: { groupId: "group-a", groupName: "Operations" },
      newValues: { groupId: "group-b", groupName: "Research" },
      relatedEntityIds: { fromGroupId: "group-a", toGroupId: "group-b" } }),
    validAuditEvent({ entityType: "identifier", entityId: "identifier-created", actionType: "created",
      newValues: { value: "001205" } }),
    validAuditEvent({ entityType: "aliasIdentifierLink", entityId: "link-added", actionType: "added",
      newValues: { aliasId: "alias-a", identifierId: "id-a", aliasName: "Falcon", identifierValue: "001205" },
      relatedEntityIds: { aliasId: "alias-a", identifierId: "id-a" } }),
    validAuditEvent({ entityType: "aliasIdentifierLink", entityId: "link-removed", actionType: "removed",
      previousValues: { aliasId: "alias-a", identifierId: "id-a", aliasName: "Falcon", identifierValue: "001205" },
      newValues: {}, relatedEntityIds: { aliasId: "alias-a", identifierId: "id-a" } })
  ];
  for (const [index, event] of events.entries()) {
    await assertSucceeds(db.doc(`auditEvents/valid-shape-${index}`).set(event));
  }
});

test("audit events reject unauthenticated access, mismatched actors, and invalid schemas", async () => {
  const db = signedInDb();
  const valid = validAuditEvent();
  await assertFails(testEnvironment.unauthenticatedContext().firestore().collection("auditEvents").get());
  await assertFails(testEnvironment.unauthenticatedContext().firestore().doc("auditEvents/unauth").set(valid));

  await assertFails(db.doc("auditEvents/wrong-actor").set(validAuditEvent({ actorUid: "somebody-else" })));
  await assertFails(db.doc("auditEvents/wrong-email").set(validAuditEvent({ actorEmail: "forged@example.com" })));
  await assertFails(db.doc("auditEvents/invalid-action").set(validAuditEvent({ actionType: "deleted" })));
  await assertFails(db.doc("auditEvents/extra-field").set(validAuditEvent({ isAdmin: true })));
  await assertFails(db.doc("auditEvents/stale-timestamp").set(validAuditEvent({
    occurredAt: firebase.firestore.Timestamp.fromDate(new Date("2026-01-01T00:00:00Z"))
  })));
});

test("audit events cannot be updated or deleted", async () => {
  const db = signedInDb();
  const eventRef = db.doc("auditEvents/immutable");
  await assertSucceeds(eventRef.set(validAuditEvent()));
  await assertFails(eventRef.update({ actionType: "renamed" }));
  await assertFails(eventRef.delete());
});

test("a failed audit event rejects the matching batched data mutation", async () => {
  const db = signedInDb();
  const batch = db.batch();
  batch.set(db.doc("groups/must-not-commit"), validGroup("No audit"));
  batch.set(db.doc("auditEvents/rejected"), validAuditEvent({ actorUid: "wrong-user" }));

  await assertFails(batch.commit());
  const group = await assertSucceeds(db.doc("groups/must-not-commit").get());
  assert.equal(group.exists, false);
});
