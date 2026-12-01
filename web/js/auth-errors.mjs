const AUTH_ERROR_MESSAGES = Object.freeze({
  "auth/invalid-credential": "Неправильний логін або пароль.",
  "auth/invalid-email": "Неправильний логін або пароль.",
  "auth/user-not-found": "Неправильний логін або пароль.",
  "auth/wrong-password": "Неправильний логін або пароль.",
  "auth/user-disabled": "Обліковий запис вимкнено. Зверніться до адміністратора.",
  "auth/too-many-requests": "Забагато спроб. Зачекайте й повторіть.",
  "auth/network-request-failed": "Не вдалося з’єднатися з Firebase. Перевірте інтернет і повторіть спробу.",
  "auth/invalid-api-key": "Неправильна конфігурація Firebase. Зверніться до адміністратора.",
  "auth/app-not-authorized": "Цей вебзастосунок не авторизовано у Firebase. Зверніться до адміністратора."
});

export function getAuthErrorMessage(error, fallback = "Не вдалося увійти. Перевірте з’єднання та повторіть спробу.") {
  return AUTH_ERROR_MESSAGES[error?.code] ?? fallback;
}
