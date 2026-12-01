import { loginToServiceEmail } from "./login.mjs";

const FIREBASE_AUTH_SDK = "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

async function loadAuthDependencies() {
  const [firebaseAuth, { auth }] = await Promise.all([
    import(FIREBASE_AUTH_SDK),
    import("./firebase.js")
  ]);
  return { firebaseAuth, auth };
}

export async function observeAuth(onUser, onError) {
  try {
    const { firebaseAuth, auth } = await loadAuthDependencies();
    return firebaseAuth.onAuthStateChanged(auth, onUser, onError);
  } catch (error) {
    onError(error);
    return () => {};
  }
}

// Accepts a login (not an email). Invalid logins are rejected before any Firebase request.
export async function signIn(login, password) {
  const email = loginToServiceEmail(login);
  const { firebaseAuth, auth } = await loadAuthDependencies();
  return firebaseAuth.signInWithEmailAndPassword(auth, email, password);
}

export async function logOut() {
  const { firebaseAuth, auth } = await loadAuthDependencies();
  return firebaseAuth.signOut(auth);
}
