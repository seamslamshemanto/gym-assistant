// Firebase configuration and initialization (Firebase JS SDK v11 modular CDN).
// Replace the placeholder values below with your project's config from:
// Firebase Console -> Project Settings -> General -> Your apps -> Web app.

import { initializeApp } from "https://www.gstatic.com/firebasejs/11.4.0/firebase-app.js";
import {
  getAuth,
  setPersistence,
  browserLocalPersistence,
  GoogleAuthProvider
} from "https://www.gstatic.com/firebasejs/11.4.0/firebase-auth.js";
import {
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager
} from "https://www.gstatic.com/firebasejs/11.4.0/firebase-firestore.js";

export const FIREBASE_CONFIG = {
  apiKey: "AIzaSyAN77yP11vf4mLzoUGNySPaXk2xw9HWW-o",
  authDomain: "gym-assistant-168b0.firebaseapp.com",
  projectId: "gym-assistant-168b0",
  storageBucket: "gym-assistant-168b0.firebasestorage.app",
  messagingSenderId: "749740791943",
  appId: "1:749740791943:web:c06624fb660813468f8022",
  measurementId: "G-V96LZ2TN0W"
};

/**
 * Checks whether the user has replaced the placeholder Firebase config.
 * @returns {boolean}
 */
export function isFirebaseConfigured() {
  return (
    Boolean(FIREBASE_CONFIG.apiKey) &&
    FIREBASE_CONFIG.apiKey !== "YOUR_API_KEY" &&
    Boolean(FIREBASE_CONFIG.projectId) &&
    FIREBASE_CONFIG.projectId !== "YOUR_PROJECT_ID"
  );
}

let app = null;
let auth = null;
let db = null;
let googleProvider = null;

if (isFirebaseConfigured()) {
  app = initializeApp(FIREBASE_CONFIG);
  auth = getAuth(app);

  // Keep users signed in across browser restarts.
  setPersistence(auth, browserLocalPersistence).catch((err) => {
    console.warn("Could not set local auth persistence:", err);
  });

  // Enable offline Firestore cache for workouts, logs, and profile data.
  db = initializeFirestore(app, {
    localCache: persistentLocalCache({
      tabManager: persistentMultipleTabManager()
    })
  });

  googleProvider = new GoogleAuthProvider();
  googleProvider.setCustomParameters({ prompt: "select_account" });
}

export { app, auth, db, googleProvider };
