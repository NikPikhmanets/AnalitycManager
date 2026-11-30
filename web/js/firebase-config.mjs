// Replace these placeholders with the Firebase web app configuration supplied
// by the project administrator. Web app configuration is not a service account key.
export const firebaseConfig = Object.freeze({
  apiKey: "№;№;№;№;",
  authDomain: "analitycmanager.firebaseapp.com",
  projectId: "analitycmanager",
  appId: "1:454693808000:web:18bac2596c53eb24744365"
});

export const FIREBASE_CONFIGURATION_ERROR = "Firebase ще не налаштовано. Попросіть адміністратора надати конфігурацію вебзастосунку та додайте її у web/js/firebase-config.mjs.";

export function isFirebaseConfigured(config) {
  const requiredKeys = ["apiKey", "authDomain", "projectId", "appId"];
  return requiredKeys.every((key) => {
    const value = config[key];
    return typeof value === "string" && value.trim().length > 0 && !value.startsWith("REPLACE_WITH_");
  });
}

export const firebaseConfigured = isFirebaseConfigured(firebaseConfig);

export function getFirebaseConfigurationState(config) {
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
