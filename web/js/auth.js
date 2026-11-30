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

export async function signIn(email, password) {
  const { firebaseAuth, auth } = await loadAuthDependencies();
  return firebaseAuth.signInWithEmailAndPassword(auth, email, password);
}

export async function logOut() {
  const { firebaseAuth, auth } = await loadAuthDependencies();
  return firebaseAuth.signOut(auth);
}
