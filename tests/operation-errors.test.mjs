import test from "node:test";
import assert from "node:assert/strict";
import { getErrorField, getOperationErrorMessage, getSyncErrorMessage } from "../web/js/operation-errors.mjs";
import { validateName, assertUniqueGroupName, assertUniqueAliasName } from "../web/js/validation.mjs";
import { FIREBASE_CONFIGURATION_ERROR, assertFirebaseConfigured } from "../web/js/firebase-config.mjs";

const caught = (fn) => { try { fn(); } catch (error) { return error; } assert.fail("expected an error"); };

test("validation errors keep their own user-facing text", () => {
  const empty = caught(() => validateName("   ", "Підрозділ"));
  assert.equal(getOperationErrorMessage(empty, "зберегти підрозділ"), "Введіть назву: підрозділ.");
  const duplicate = caught(() => assertUniqueGroupName("відділ а", [{ id: "g1", name: "Відділ А" }]));
  assert.equal(getOperationErrorMessage(duplicate, "зберегти підрозділ"), "Підрозділ із такою назвою вже існує.");
});

test("configuration guard message is shown as is", () => {
  const error = caught(() => assertFirebaseConfigured(false));
  assert.equal(getOperationErrorMessage(error, "зберегти підрозділ"), FIREBASE_CONFIGURATION_ERROR);
});

test("Firebase error codes get understandable messages", () => {
  const cases = {
    "permission-denied": /Доступ заборонено/,
    "unauthenticated": /Увійдіть знову/,
    "unavailable": /інтернет/,
    "network-request-failed": /інтернет/,
    "deadline-exceeded": /не відповів вчасно/,
    "aborted": /інший користувач/,
    "resource-exhausted": /ліміт/
  };
  for (const [code, pattern] of Object.entries(cases)) {
    assert.match(getOperationErrorMessage({ code }, "зберегти підрозділ"), pattern, code);
  }
});

test("unknown errors name the action that failed", () => {
  assert.equal(
    getOperationErrorMessage(new Error("boom"), "зберегти псевдонім"),
    "Не вдалося виконати дію «зберегти псевдонім». Перевірте з’єднання та повторіть спробу."
  );
  assert.match(getOperationErrorMessage(undefined, "додати ID"), /«додати ID»/);
});

test("errors point to the dialog field they refer to", () => {
  assert.equal(getErrorField(caught(() => validateName("", "Псевдонім"))), "name");
  assert.equal(getErrorField(caught(() => assertUniqueGroupName("a", [{ id: "1", name: "A" }]))), "name");
  assert.equal(getErrorField(caught(() => assertUniqueAliasName("a", [{ id: "1", name: "A", groupId: "g" }], "g"))), "name");
  assert.equal(getErrorField({ code: "data/group-not-found" }), "group");
  assert.equal(getErrorField({ code: "data/invalid-identifier" }), "identifier");
  assert.equal(getErrorField({ code: "data/duplicate-link" }), "identifier");
  assert.equal(getErrorField({ code: "permission-denied" }), null);
  assert.equal(getErrorField(undefined), null);
});

test("live update (onSnapshot) errors get understandable messages", () => {
  assert.match(getSyncErrorMessage({ code: "permission-denied" }), /Немає доступу до даних/);
  assert.match(getSyncErrorMessage({ code: "unauthenticated" }), /Увійдіть знову/);
  for (const code of ["unavailable", "network-request-failed", "deadline-exceeded"]) {
    assert.match(getSyncErrorMessage({ code }), /Втрачено з’єднання.*останні отримані дані/, code);
  }
  assert.match(getSyncErrorMessage(new Error("x")), /Не вдалося отримати оновлення даних/);
  const config = caught(() => assertFirebaseConfigured(false));
  assert.equal(getSyncErrorMessage(config), FIREBASE_CONFIGURATION_ERROR);
});
