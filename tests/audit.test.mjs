import assert from "node:assert/strict";
import test from "node:test";
import { buildAuditEvent } from "../web/js/data.js";

test("audit events capture actor, server timestamp, entity, action, and changes", () => {
  const serverTimestamp = { serverTimestamp: true };
  const event = buildAuditEvent({ serverTimestamp: () => serverTimestamp }, {
    uid: "moderator-1",
    email: "mod@example.com"
  }, {
    entityType: "alias",
    entityId: "alias-1",
    actionType: "renamed",
    previousValues: { name: "Eagle" },
    newValues: { name: "Falcon" },
    relatedEntityIds: { groupId: "group-1" }
  });

  assert.deepEqual(event, {
    occurredAt: serverTimestamp,
    actorUid: "moderator-1",
    actorEmail: "mod@example.com",
    entityType: "alias",
    entityId: "alias-1",
    actionType: "renamed",
    previousValues: { name: "Eagle" },
    newValues: { name: "Falcon" },
    relatedEntityIds: { groupId: "group-1" }
  });
});

test("audit events reject missing authenticated actor and default missing values", () => {
  assert.throws(() => buildAuditEvent({ serverTimestamp: () => null }, null, {}), {
    code: "data/auth-required"
  });
  const event = buildAuditEvent({ serverTimestamp: () => "server-time" }, {
    uid: "moderator-2"
  }, { entityType: "identifier", entityId: "id-1", actionType: "created" });
  assert.equal(event.actorEmail, "");
  assert.deepEqual(event.previousValues, {});
  assert.deepEqual(event.newValues, {});
  assert.deepEqual(event.relatedEntityIds, {});
});
