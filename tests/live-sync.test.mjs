import test from "node:test";
import assert from "node:assert/strict";
import { createDataAccess } from "../web/js/data.js";
import { SYNCED_COLLECTIONS, createWorkspaceSync } from "../web/js/workspace-sync.mjs";
import { createFakeFirestore } from "./support/fake-firestore.mjs";

const ACTOR = { uid: "u1", email: "moderator01@analitycmanager.local" };
const seed = () => ({
  groups: { g1: { name: "Відділ А", createdAt: "T0", updatedAt: "T0" } },
  aliases: { a1: { name: "Night", groupId: "g1", createdAt: "T0", updatedAt: "T0" } },
  identifiers: {},
  aliasIdentifierLinks: {},
  auditEvents: {}
});

// data.js + workspace-sync.mjs wired together the way app.js does it.
async function setup() {
  const fake = createFakeFirestore(seed());
  const access = createDataAccess(true, async () => fake.firestore, async () => ({ db: {}, auth: { currentUser: ACTOR } }));
  const changes = [];
  const errors = [];
  const sync = createWorkspaceSync({
    subscribe: access.subscribeToCollection,
    onChange: (name) => changes.push(name),
    onError: (name, error) => errors.push([name, error.code])
  });
  sync.start();
  assert.equal(await sync.waitFor(() => sync.isReady(SYNCED_COLLECTIONS), 1000), true, "initial snapshots");
  return { fake, access, sync, changes, errors };
}

const until = (sync, predicate) => sync.waitFor(predicate, 1000);

test("after subscribing, the initial data of every collection is available", async () => {
  const { fake, sync } = await setup();
  assert.deepEqual(sync.get("groups"), [{ id: "g1", name: "Відділ А", createdAt: "T0", updatedAt: "T0" }]);
  assert.deepEqual(sync.get("aliases").map((alias) => alias.name), ["Night"]);
  assert.deepEqual(fake.activeListenerNames(), [...SYNCED_COLLECTIONS].sort());
  assert.ok(fake.snapshotDataOptions.every((options) => options?.serverTimestamps === "estimate"));
  assert.equal(fake.getDocsCalls(), 0, "no getDocs reads for the listing");
});

test("a change by another user arrives without reloading", async () => {
  const { fake, sync } = await setup();
  fake.externalSet("aliases", "a2", { name: "Wolf", groupId: "g1", createdAt: "T1", updatedAt: "T1" });
  assert.equal(await until(sync, () => sync.get("aliases").some((alias) => alias.name === "Wolf")), true);
  fake.externalSet("groups", "g1", { name: "Відділ А (новий)", createdAt: "T0", updatedAt: "T2" });
  assert.equal(await until(sync, () => sync.get("groups")[0].name === "Відділ А (новий)"), true);
  fake.externalSet("auditEvents", "e1", { actionType: "created", occurredAt: "T3" });
  assert.equal(await until(sync, () => sync.get("auditEvents").length === 1), true);
});

test("local operations arrive through the listeners once, without duplicates or reloads", async () => {
  const { fake, access, sync } = await setup();
  const readsBefore = fake.getDocsCalls();

  const { id: groupId } = await access.createGroup("Відділ Б");
  assert.equal(await until(sync, () => sync.get("groups").some((group) => group.id === groupId)), true);

  await access.updateAlias("a1", "Night Owl", groupId);
  assert.equal(await until(sync, () => sync.get("aliases")[0].name === "Night Owl"), true);
  assert.equal(sync.get("aliases")[0].groupId, groupId);

  const { linkId, identifierId } = await access.addIdentifierToAlias("a1", "007");
  assert.equal(await until(sync, () => sync.get("aliasIdentifierLinks").length === 1), true);
  assert.deepEqual(sync.get("identifiers").map((identifier) => identifier.value), ["007"]);

  await access.removeIdentifierFromAlias(linkId);
  assert.equal(await until(sync, () => sync.get("aliasIdentifierLinks").length === 0), true);
  assert.ok(sync.get("identifiers").some((identifier) => identifier.id === identifierId), "identifier kept");

  await until(sync, () => sync.get("auditEvents").length === 6);
  assert.deepEqual(sync.get("auditEvents").map((event) => event.actionType).sort(),
    ["added", "created", "created", "moved", "removed", "renamed"]);
  assert.equal(sync.get("groups").length, 2, "no duplicated records");
  assert.equal(fake.activeListenerCount(), 5, "still one listener per collection");
  // Only the validation reads that operations already did before (groups/aliases), no full reload.
  assert.ok(fake.getDocsCalls() - readsBefore <= 4);
});

test("logout closes every Firestore listener", async () => {
  const { fake, sync } = await setup();
  assert.equal(fake.activeListenerCount(), 5);
  sync.stop();
  assert.equal(fake.activeListenerCount(), 0);
  fake.externalSet("groups", "g9", { name: "Після виходу" });
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.deepEqual(sync.get("groups"), []);
});

test("signing in again does not leave duplicate Firestore listeners", async () => {
  const { fake, sync } = await setup();
  const settle = () => new Promise((resolve) => setTimeout(resolve, 20));
  sync.start();
  await settle();
  sync.start();
  await settle();
  assert.equal(sync.isReady(SYNCED_COLLECTIONS), true);
  assert.equal(sync.activeSubscriptionCount(), 5);
  assert.equal(fake.activeListenerCount(), 5);
  assert.deepEqual(fake.activeListenerNames(), [...SYNCED_COLLECTIONS].sort());
});

test("a listener error is reported and the other collections keep syncing", async () => {
  const { fake, sync, errors } = await setup();
  fake.failListeners("auditEvents", { code: "permission-denied" });
  assert.deepEqual(errors, [["auditEvents", "permission-denied"]]);
  fake.externalSet("groups", "g2", { name: "Відділ В" });
  assert.equal(await until(sync, () => sync.get("groups").length === 2), true);
  sync.stop();
  assert.equal(fake.activeListenerCount(), 0);
});
