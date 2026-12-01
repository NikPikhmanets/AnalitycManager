// User-facing messages for failed data operations (shown inside the dialog that started them).
const FIREBASE_MESSAGES = Object.freeze({
  "permission-denied": "Доступ заборонено. Перевірте обліковий запис і правила Firestore.",
  "unauthenticated": "Сеанс завершився. Увійдіть знову й повторіть спробу.",
  "unavailable": "Не вдалося з’єднатися з Firestore. Перевірте інтернет і повторіть спробу.",
  "network-request-failed": "Не вдалося з’єднатися з Firestore. Перевірте інтернет і повторіть спробу.",
  "deadline-exceeded": "Сервер не відповів вчасно. Перевірте інтернет і повторіть спробу.",
  "aborted": "Дані щойно змінив інший користувач. Повторіть спробу.",
  "resource-exhausted": "Перевищено ліміт запитів до Firestore. Зачекайте й повторіть спробу."
});

export function getOperationErrorMessage(error, action) {
  // Validation and data-integrity errors (data/*) and the configuration guard carry their own text.
  if (error?.code?.startsWith("data/") || error?.code === "firebase/not-configured") return error.message;
  return FIREBASE_MESSAGES[error?.code]
    ?? `Не вдалося виконати дію «${action}». Перевірте з’єднання та повторіть спробу.`;
}

// Which form field an error refers to, so the dialog can highlight and focus it.
export function getErrorField(error) {
  switch (error?.code) {
    case "data/empty-name":
    case "data/duplicate-group-name":
    case "data/duplicate-alias-name":
      return "name";
    case "data/group-not-found":
      return "group";
    case "data/invalid-identifier":
    case "data/duplicate-link":
    case "data/identifier-id-collision":
      return "identifier";
    default:
      return null;
  }
}
