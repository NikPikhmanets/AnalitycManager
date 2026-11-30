// The Firebase web API key lives in a separate, git-ignored file (see API_KEY_FILE).
// Copy web/js/firebase-api-key.example.mjs to web/js/firebase-api-key.mjs and set API_KEY.
// Web app configuration is not a service account key.
export const API_KEY_FILE = "web/js/firebase-api-key.mjs";

export const FIREBASE_API_KEY_MISSING_ERROR =
  `Не знайдено API_KEY`;

export const FIREBASE_API_KEY_INVALID_ERROR =
  `API_KEY у файлі ${API_KEY_FILE} має неправильний формат. `;

export const FIREBASE_CONFIGURATION_ERROR = "Доступ до онлайн данних ще не налаштовано.";

// Dynamic import: a missing key file must not break module loading.
let importedApiKey = "";
try {
  ({ API_KEY: importedApiKey = "" } = await import("./firebase-api-key.mjs"));
} catch {
  importedApiKey = "";
}

export const firebaseConfig = Object.freeze({
  apiKey: typeof importedApiKey === "string" ? importedApiKey.trim() : "",
  authDomain: "analitycmanager.firebaseapp.com",
  projectId: "analitycmanager",
  appId: "1:454693808000:web:18bac2596c53eb24744365"
});

// Firebase web API keys are Google API keys: "AIza" followed by 35 characters.
export function isValidApiKey(value) {
  return typeof value === "string" && /^AIza[0-9A-Za-z_-]{35}$/.test(value);
}

export function isFirebaseConfigured(config) {
  const requiredKeys = ["authDomain", "projectId", "appId"];
  return isValidApiKey(config.apiKey) && requiredKeys.every((key) => {
    const value = config[key];
    return typeof value === "string" && value.trim().length > 0 && !value.startsWith("REPLACE_WITH_");
  });
}

export const firebaseConfigured = isFirebaseConfigured(firebaseConfig);

export function getFirebaseConfigurationState(config) {
  if (typeof config.apiKey !== "string" || config.apiKey.trim() === "") {
    return { configured: false, errorMessage: FIREBASE_API_KEY_MISSING_ERROR };
  }
  if (!isValidApiKey(config.apiKey)) {
    return { configured: false, errorMessage: FIREBASE_API_KEY_INVALID_ERROR };
  }
  const configured = isFirebaseConfigured(config);
  return {
    configured,
    errorMessage: configured ? "" : FIREBASE_CONFIGURATION_ERROR
  };
}

export function assertFirebaseConfigured(configured) {
  if (!configured) {
    const error = new Error(FIREBASE_CONFIGURATION_ERROR);
    error.code = "firebase/not-configured";
    throw error;
  }
}
