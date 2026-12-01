import test from "node:test";
import assert from "node:assert/strict";
import { createDataAccess } from "../web/js/data.js";

const ACTOR = { uid: "u1", email: "moderator01@analitycmanager.local" };

// In-memory Firestore covering the calls updateAlias makes. Writes are applied on commit and recorded.
function createFakeFirestore() {
  const store = {
    groups: { g1: { name: "Відділ А" }, g2: { name: "Відділ Б" } },
    aliases: {
      a1: { name: "Night", groupId: "g1", createdAt: "T0", updatedAt: "T0" },
      a2: { name: "Falcon", groupId: "g2", createdAt: "T0", updatedAt: "T0" }
    },
    auditEvents: {}
  };
  const writes = [];
  let autoId = 0;
  const firestore = {
    collection: (db, name) => ({ name }),
    doc: (parent, collectionName, id) => (collectionName === undefined
      ? { col: parent.name, id: `auto-${++autoId}` }
      : { col: collectionName, id }),
    getDocs: async ({ name }) => ({
      docs: Object.entries(store[name] ?? {}).map(([id, data]) => ({ id, data: () => ({ ...data }) }))
    }),
    serverTimestamp: () => "SERVER_TIME",
    runTransaction: async (db, callback) => {
      const pending = [];
      const transaction = {
        get: async ({ col, id }) => {
          const data = store[col]?.[id];
          return { exists: () => data !== undefined, data: () => ({ ...data }) };
        },
        set: (ref, data) => { pending.push({ op: "set", ...ref, data }); return transaction; },
        update: (ref, data) => { pending.push({ op: "update", ...ref, data }); return transaction; }
      };
      const result = callback(transaction);
      if (typeof result?.then !== "function") throw new Error("Transaction callback must return a Promise");
      const value = await result;
      for (const write of pending) {
        writes.push(write);
        store[write.col][write.id] = write.op === "set" ? write.data : { ...store[write.col][write.id], ...write.data };
      }
      return value;
    }
  };
  return { firestore, store, writes };
}

function setup() {
  const fake = createFakeFirestore();
  const access = createDataAccess(true, async () => fake.firestore, async () => ({ db: {}, auth: { currentUser: ACTOR } }));
  const auditEvents = () => Object.values(fake.store.auditEvents);
  return { ...fake, access, auditEvents };
}

const auditBase = { occurredAt: "SERVER_TIME", actorUid: ACTOR.uid, actorEmail: ACTOR.email, entityType: "alias", entityId: "a1" };

test("no change: nothing is written and no audit event is created", async () => {
  const { access, store, writes, auditEvents } = setup();
  const before = structuredClone(store.aliases.a1);
  assert.deepEqual(await access.updateAlias("a1", "Night", "g1"), { changed: false });
  assert.deepEqual(writes, []);
  assert.deepEqual(auditEvents(), []);
  assert.deepEqual(store.aliases.a1, before);
});

test("no change after trimming the entered name", async () => {
  const { access, writes } = setup();
  assert.deepEqual(await access.updateAlias("a1", "  Night  ", "g1"), { changed: false });
  assert.deepEqual(writes, []);
});

test("rename only: updates the alias and records one renamed event", async () => {
  const { access, store, writes, auditEvents } = setup();
  assert.deepEqual(await access.updateAlias("a1", "Night Owl", "g1"), { changed: true });
  assert.deepEqual(store.aliases.a1, { name: "Night Owl", groupId: "g1", createdAt: "T0", updatedAt: "SERVER_TIME" });
  assert.equal(writes.length, 2);
  assert.deepEqual(auditEvents(), [{
    ...auditBase, actionType: "renamed",
    previousValues: { name: "Night" }, newValues: { name: "Night Owl" },
    relatedEntityIds: { groupId: "g1" }
  }]);
});

test("a change of letter case only is a rename", async () => {
  const { access, auditEvents } = setup();
  assert.deepEqual(await access.updateAlias("a1", "NIGHT", "g1"), { changed: true });
  assert.deepEqual(auditEvents().map((event) => [event.actionType, event.previousValues.name, event.newValues.name]), [["renamed", "Night", "NIGHT"]]);
});

test("move only: updates the group and records one moved event", async () => {
  const { access, store, writes, auditEvents } = setup();
  assert.deepEqual(await access.updateAlias("a1", "Night", "g2"), { changed: true });
  assert.deepEqual(store.aliases.a1, { name: "Night", groupId: "g2", createdAt: "T0", updatedAt: "SERVER_TIME" });
  assert.equal(writes.length, 2);
  assert.deepEqual(auditEvents(), [{
    ...auditBase, actionType: "moved",
    previousValues: { groupId: "g1", groupName: "Відділ А" },
    newValues: { groupId: "g2", groupName: "Відділ Б" },
    relatedEntityIds: { fromGroupId: "g1", toGroupId: "g2" }
  }]);
});

test("rename and move together: one update with renamed and moved events", async () => {
  const { access, store, writes, auditEvents } = setup();
  assert.deepEqual(await access.updateAlias("a1", "Night Owl", "g2"), { changed: true });
  assert.deepEqual(store.aliases.a1, { name: "Night Owl", groupId: "g2", createdAt: "T0", updatedAt: "SERVER_TIME" });
  assert.deepEqual(writes.map((write) => [write.op, write.col]), [
    ["update", "aliases"], ["set", "auditEvents"], ["set", "auditEvents"]
  ]);
  const events = auditEvents();
  assert.deepEqual(events.map((event) => event.actionType), ["renamed", "moved"]);
  assert.deepEqual(events[0].relatedEntityIds, { groupId: "g2" });
  assert.deepEqual(events[1].relatedEntityIds, { fromGroupId: "g1", toGroupId: "g2" });
});

test("validation still runs before any write (duplicate name in target group)", async () => {
  const { access, writes } = setup();
  await assert.rejects(access.updateAlias("a1", "falcon", "g2"), { code: "data/duplicate-alias-name" });
  await assert.rejects(access.updateAlias("a1", "   ", "g1"), { code: "data/empty-name" });
  assert.deepEqual(writes, []);
});
