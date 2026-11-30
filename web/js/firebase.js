import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { firebaseConfig, firebaseConfigured } from "./firebase-config.mjs";

// Do not initialize Firebase SDK services until real project values are supplied.
const app = firebaseConfigured ? initializeApp(firebaseConfig) : null;

export { firebaseConfigured };
export const auth = app ? getAuth(app) : null;
export const db = app ? getFirestore(app) : null;
