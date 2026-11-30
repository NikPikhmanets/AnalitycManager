import test from "node:test";
import assert from "node:assert/strict";
import { getAuthErrorMessage } from "../web/js/auth-errors.mjs";

test("maps invalid credentials to a user-safe message", () => {
  assert.equal(
    getAuthErrorMessage({ code: "auth/invalid-credential" }),
    "Неправильна електронна пошта або пароль."
  );
});

test("maps Firebase connectivity errors", () => {
  assert.match(getAuthErrorMessage({ code: "auth/network-request-failed" }), /інтернет/);
});

test("uses a caller-provided fallback for unknown auth errors", () => {
  assert.equal(
    getAuthErrorMessage({ code: "auth/unexpected" }, "Не вдалося перевірити стан входу."),
    "Не вдалося перевірити стан входу."
  );
});

test("uses the login fallback when an error has no Firebase code", () => {
  assert.match(getAuthErrorMessage(new Error("unexpected")), /Не вдалося увійти/);
});
