// Authentication and user-data lifecycle helpers.
// Never stores passwords in code or Firestore.

import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithCredential,
  signOut,
  sendEmailVerification,
  sendPasswordResetEmail,
  updateProfile,
  deleteUser,
  EmailAuthProvider,
  GoogleAuthProvider,
  reauthenticateWithCredential,
  reauthenticateWithPopup
} from "https://www.gstatic.com/firebasejs/11.4.0/firebase-auth.js";
import {
  doc,
  getDoc,
  setDoc,
  deleteDoc,
  collection,
  getDocs,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/11.4.0/firebase-firestore.js";
import { auth, db, googleProvider } from "./firebase-config.js";

/**
 * Ensures a Firestore document exists for the signed-in user.
 * Stores only safe metadata (never passwords).
 * @param {import("firebase/auth").User} user
 * @param {string} [overrideName]
 */
export async function ensureUserDocument(user, overrideName = "") {
  if (!db || !user) return;
  const userRef = doc(db, "users", user.uid);
  const snap = await getDoc(userRef);

  if (!snap.exists()) {
    await setDoc(userRef, {
      displayName: overrideName || user.displayName || "Athlete",
      email: user.email || "",
      units: "metric",
      theme: localStorage.getItem("ga_theme") || "dark",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
  }
}

/**
 * Creates a new account with email and password, sets display name,
 * sends a verification email, and initializes the Firestore user record.
 */
export async function signUpWithEmail(name, email, password) {
  const credential = await createUserWithEmailAndPassword(auth, email, password);
  await updateProfile(credential.user, { displayName: name.trim() });
  await sendEmailVerification(credential.user);
  await ensureUserDocument(credential.user, name.trim());
  return credential.user;
}

/**
 * Signs in an existing user with email and password.
 */
export async function signInWithEmail(email, password) {
  const credential = await signInWithEmailAndPassword(auth, email, password);
  await ensureUserDocument(credential.user);
  return credential.user;
}

/**
 * Signs in with Google (native Capacitor plugin on Android, popup on web)
 * and initializes the Firestore user record.
 */
export async function signInWithGoogle() {
  const nativeAuth = window.Capacitor?.isNativePlatform?.()
    ? window.Capacitor?.Plugins?.FirebaseAuthentication
    : null;

  if (nativeAuth) {
    const result = await nativeAuth.signInWithGoogle({ useCredentialManager: false });
    const idToken = result?.credential?.idToken;
    if (!idToken) {
      throw new Error("Google sign-in did not return an ID token.");
    }
    const credential = await signInWithCredential(auth, GoogleAuthProvider.credential(idToken));
    await ensureUserDocument(credential.user);
    return credential.user;
  }

  const credential = await signInWithPopup(auth, googleProvider);
  await ensureUserDocument(credential.user);
  return credential.user;
}

/**
 * Sends a password reset email.
 */
export async function sendPasswordReset(email) {
  await sendPasswordResetEmail(auth, email);
}

/**
 * Resends the email verification link to the current user.
 */
export async function resendVerificationEmail() {
  if (!auth?.currentUser) throw new Error("No user is signed in.");
  await sendEmailVerification(auth.currentUser);
}

/**
 * Reloads the current user's auth profile (e.g. after verifying email).
 */
export async function refreshCurrentUser() {
  if (!auth?.currentUser) return null;
  await auth.currentUser.reload();
  return auth.currentUser;
}

/**
 * Signs out the current user.
 */
export async function signOutUser() {
  const nativeAuth = window.Capacitor?.isNativePlatform?.()
    ? window.Capacitor?.Plugins?.FirebaseAuthentication
    : null;
  if (nativeAuth) {
    await nativeAuth.signOut().catch(() => {});
  }
  if (!auth) return;
  await signOut(auth);
}

/**
 * Deletes all Firestore subcollections and the root user document for a user.
 * @param {string} uid
 */
async function deleteUserFirestoreData(uid) {
  if (!db || !uid) return;
  const subcollections = ["workouts", "logs", "weights", "achievements"];

  for (const sub of subcollections) {
    const colRef = collection(db, "users", uid, sub);
    const snapshot = await getDocs(colRef);
    const deletions = snapshot.docs.map((d) => deleteDoc(d.ref));
    await Promise.all(deletions);
  }

  await deleteDoc(doc(db, "users", uid));
}

/**
 * Permanently deletes the user's Firestore data and Firebase Auth account.
 * If Firebase requires recent login, returns { needsReauth: true, providerId }.
 * @param {string} [passwordForReauth]
 */
export async function deleteUserAccount(passwordForReauth = "") {
  const user = auth?.currentUser;
  if (!user) throw new Error("No user is signed in.");

  const providerId = user.providerData?.[0]?.providerId || "password";

  try {
    if (passwordForReauth && providerId === "password") {
      const credential = EmailAuthProvider.credential(user.email, passwordForReauth);
      await reauthenticateWithCredential(user, credential);
    }

    // Delete Firestore data while the user is still authenticated (required by security rules).
    await deleteUserFirestoreData(user.uid);
    await deleteUser(user);
    return { deleted: true };
  } catch (error) {
    if (error.code === "auth/requires-recent-login") {
      if (providerId === "google.com") {
        await reauthenticateWithPopup(user, new GoogleAuthProvider());
        await deleteUserFirestoreData(user.uid);
        await deleteUser(user);
        return { deleted: true };
      }
      return { needsReauth: true, providerId };
    }
    throw error;
  }
}

/**
 * Maps Firebase Auth error codes to clear, beginner-friendly messages.
 * @param {any} error
 * @returns {string}
 */
export function mapAuthError(error) {
  const code = error?.code || "";
  const messages = {
    "auth/invalid-email": "Please enter a valid email address.",
    "auth/user-disabled": "This account has been disabled. Contact support for help.",
    "auth/user-not-found": "No account was found with that email.",
    "auth/wrong-password": "Incorrect password. Please try again.",
    "auth/invalid-credential": "Incorrect email or password. Please check and try again.",
    "auth/email-already-in-use": "An account with this email already exists. Try signing in instead.",
    "auth/weak-password": "Password must be at least 6 characters long.",
    "auth/too-many-requests": "Too many attempts. Please wait a moment and try again.",
    "auth/network-request-failed": "Network error. Check your internet connection and try again.",
    "auth/popup-closed-by-user": "Google sign-in was cancelled before completing.",
    "auth/popup-blocked": "Popup was blocked by your browser. Please allow popups for this site.",
    "auth/requires-recent-login": "For security, please confirm your password before deleting your account."
  };

  return messages[code] || error?.message || "Something went wrong. Please try again.";
}
