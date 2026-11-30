import test from "node:test";
import assert from "node:assert/strict";
import {
  assertFirebaseConfigured,
  FIREBASE_API_KEY_INVALID_ERROR,
  FIREBASE_API_KEY_MISSING_ERROR,
  FIREBASE_CONFIGURATION_ERROR,
  getFirebaseConfigurationState,
  isFirebaseConfigured,
  isValidApiKey
} from "../web/js/firebase-config.mjs";

const validApiKey = `AIza${"A".repeat(35)}`;
const validConfig = {
  apiKey: validApiKey,
  authDomain: "project.firebaseapp.com",
  projectId: "project",
  appId: "app"
};

test("missing API key produces the missing-key error", () => {
  for (const apiKey of [undefined, "", "   "]) {
    const state = getFirebaseConfigurationState({ ...validConfig, apiKey });
    assert.equal(state.configured, false);
    assert.equal(state.errorMessage, FIREBASE_API_KEY_MISSING_ERROR);
  }
});

test("malformed API key produces the invalid-format error naming the key file", () => {
  for (const apiKey of ["№;№;№;№;", "REPLACE_WITH_FIREBASE_API_KEY", "AIzashort", `${validApiKey}x`]) {
    const state = getFirebaseConfigurationState({ ...validConfig, apiKey });
    assert.equal(state.configured, false);
    assert.equal(state.errorMessage, FIREBASE_API_KEY_INVALID_ERROR);
  }
  assert.match(FIREBASE_API_KEY_INVALID_ERROR, /web\/js\/firebase-api-key\.mjs/);
});

test("valid API key with placeholder project values produces the configuration error", () => {
  const state = getFirebaseConfigurationState({ ...validConfig, projectId: "REPLACE_WITH_PROJECT_ID" });
  assert.equal(state.configured, false);
  assert.equal(state.errorMessage, FIREBASE_CONFIGURATION_ERROR);
});

test("Firestore access guard returns a clear configuration error", () => {
  assert.throws(
    () => assertFirebaseConfigured(false),
    (error) => error.code === "firebase/not-configured" && error.message === FIREBASE_CONFIGURATION_ERROR
  );
  assert.doesNotThrow(() => assertFirebaseConfigured(true));
});

test("API key format check accepts only Firebase web API keys", () => {
  assert.equal(isValidApiKey(validApiKey), true);
  assert.equal(isValidApiKey(`AIza${"a1_-".repeat(8)}abc`), true);
  assert.equal(isValidApiKey("key"), false);
  assert.equal(isValidApiKey(null), false);
});

test("configuration is incomplete when any value is missing or still a placeholder", () => {
  assert.equal(isFirebaseConfigured({ ...validConfig, projectId: "REPLACE_WITH_PROJECT_ID" }), false);
  assert.equal(isFirebaseConfigured({ ...validConfig, projectId: "   " }), false);
  assert.equal(isFirebaseConfigured({ ...validConfig, apiKey: "key" }), false);
  assert.equal(isFirebaseConfigured({}), false);
});

test("configuration is accepted only when every value is populated", () => {
  assert.equal(isFirebaseConfigured(validConfig), true);
  assert.equal(getFirebaseConfigurationState(validConfig).configured, true);
  assert.equal(getFirebaseConfigurationState(validConfig).errorMessage, "");
});
