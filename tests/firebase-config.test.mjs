import test from "node:test";
import assert from "node:assert/strict";
import {
  assertFirebaseConfigured,
  getFirebaseConfigurationState,
  isFirebaseConfigured
} from "../web/js/firebase-config.mjs";

const placeholderConfig = {
  apiKey: "REPLACE_WITH_FIREBASE_API_KEY",
  authDomain: "REPLACE_WITH_PROJECT_ID.firebaseapp.com",
  projectId: "REPLACE_WITH_PROJECT_ID",
  appId: "REPLACE_WITH_FIREBASE_APP_ID"
};

test("placeholder configuration produces a dedicated configuration-error state", () => {
  const state = getFirebaseConfigurationState(placeholderConfig);
  assert.equal(state.configured, false);
  assert.match(state.errorMessage, /web\/js\/firebase-config\.mjs/);
});

test("Firestore access guard returns a clear configuration error", () => {
  assert.throws(
    () => assertFirebaseConfigured(false),
    (error) => error.code === "firebase/not-configured" && /Firebase ще не налаштовано/.test(error.message)
  );
  assert.doesNotThrow(() => assertFirebaseConfigured(true));
});

test("configuration is incomplete when any value is missing or still a placeholder", () => {
  assert.equal(isFirebaseConfigured({ apiKey: "key", projectId: "REPLACE_WITH_PROJECT_ID" }), false);
  assert.equal(isFirebaseConfigured({ apiKey: "key", projectId: "   " }), false);
  assert.equal(isFirebaseConfigured({}), false);
});

test("configuration is accepted only when every value is populated", () => {
  assert.equal(isFirebaseConfigured({
    apiKey: "key",
    authDomain: "project.firebaseapp.com",
    projectId: "project",
    appId: "app"
  }), true);
});
