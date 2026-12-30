// Central application state + Cloud Firestore & local offline persistence.
// All user data is stored under users/{uid} so Firestore security rules isolate each user.

import {
  doc,
  getDoc,
  setDoc,
  collection,
  getDocs,
  addDoc,
  deleteDoc,
  query,
  orderBy,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/11.4.0/firebase-firestore.js";
import { db } from "./firebase-config.js";

const LOCAL_CACHE_PREFIX = "ga_user_cache_";

export function getDefaultProfile() {
  return {
    displayName: "Athlete",
    age: 26,
    sex: "male",
    heightCm: 175,
    weightKg: 75,
    activityLevel: "moderate",
    experience: "beginner",
    goal: "general_fitness",
    units: "metric",
    theme: localStorage.getItem("ga_theme") || "dark",
    waterGoalMl: 2600
  };
}

export function getDefaultPlanSettings() {
  return {
    goal: "general_fitness",
    experience: "beginner",
    daysPerWeek: 3,
    equipment: "full_gym",
    swaps: {} // key: "dayIndex-exerciseIndex" -> exerciseId
  };
}

export const appState = {
  user: null,
  profile: getDefaultProfile(),
  planSettings: getDefaultPlanSettings(),
  waterLogs: {}, // { "YYYY-MM-DD": ml }
  workoutLogs: [], // [{ id, date, title, durationMin, exercises: [{ exerciseId, name, sets: [{ reps, weightKg }] }], totalVolumeKg, prs }]
  weightLogs: [], // [{ id, date, weightKg }]
  personalRecords: {}, // { exerciseId: { maxWeightKg, best1RMKg, date } }
  loaded: false
};

const listeners = new Set();

export function subscribeState(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function notifyState() {
  saveLocalCache();
  listeners.forEach((fn) => fn(appState));
}

export function getTodayKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function isUnder18(profile = appState.profile) {
  const age = Number(profile?.age);
  return Number.isFinite(age) && age > 0 && age < 18;
}

function saveLocalCache() {
  if (!appState.user?.uid) return;
  try {
    const payload = {
      profile: appState.profile,
      planSettings: appState.planSettings,
      waterLogs: appState.waterLogs,
      workoutLogs: appState.workoutLogs,
      weightLogs: appState.weightLogs,
      personalRecords: appState.personalRecords
    };
    localStorage.setItem(LOCAL_CACHE_PREFIX + appState.user.uid, JSON.stringify(payload));
  } catch (e) {
    console.warn("Local cache write skipped:", e);
  }
}

function loadLocalCache(uid) {
  try {
    const raw = localStorage.getItem(LOCAL_CACHE_PREFIX + uid);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

/**
 * Loads the signed-in user's profile, plan, logs, and weights from Firestore
 * (with offline fallback to Firestore persistent cache & localStorage).
 */
export async function loadUserData(user) {
  appState.user = user;
  const cached = loadLocalCache(user.uid);
  if (cached) {
    appState.profile = { ...getDefaultProfile(), ...cached.profile };
    appState.planSettings = { ...getDefaultPlanSettings(), ...cached.planSettings };
    appState.waterLogs = cached.waterLogs || {};
    appState.workoutLogs = cached.workoutLogs || [];
    appState.weightLogs = cached.weightLogs || [];
    appState.personalRecords = cached.personalRecords || {};
  } else {
    appState.profile = {
      ...getDefaultProfile(),
      displayName: user.displayName || "Athlete"
    };
    appState.planSettings = getDefaultPlanSettings();
    appState.waterLogs = {};
    appState.workoutLogs = [];
    appState.weightLogs = [];
    appState.personalRecords = {};
  }

  if (db) {
    try {
      const userRef = doc(db, "users", user.uid);
      const userSnap = await getDoc(userRef);
      if (userSnap.exists()) {
        const data = userSnap.data();
        appState.profile = {
          ...getDefaultProfile(),
          displayName: data.displayName || user.displayName || "Athlete",
          ...(data.profile || {}),
          units: data.units || data.profile?.units || "metric",
          theme: data.theme || data.profile?.theme || "dark"
        };
        if (data.planSettings) {
          appState.planSettings = { ...getDefaultPlanSettings(), ...data.planSettings };
        }
        if (data.waterLogs) {
          appState.waterLogs = data.waterLogs;
        }
        if (data.personalRecords) {
          appState.personalRecords = data.personalRecords;
        }
      }

      // Load workout logs
      const logsQ = query(collection(db, "users", user.uid, "logs"), orderBy("date", "desc"));
      const logsSnap = await getDocs(logsQ);
      appState.workoutLogs = logsSnap.docs.map((d) => ({ id: d.id, ...d.data() }));

      // Load weight logs
      const weightsQ = query(collection(db, "users", user.uid, "weights"), orderBy("date", "asc"));
      const weightsSnap = await getDocs(weightsQ);
      appState.weightLogs = weightsSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
    } catch (err) {
      console.warn("Using cached data (offline or initial load):", err);
    }
  }

  appState.loaded = true;
  notifyState();
}

export function clearUserData() {
  appState.user = null;
  appState.loaded = false;
  appState.profile = getDefaultProfile();
  appState.planSettings = getDefaultPlanSettings();
  appState.waterLogs = {};
  appState.workoutLogs = [];
  appState.weightLogs = [];
  appState.personalRecords = {};
}

export async function saveProfile(updates) {
  appState.profile = { ...appState.profile, ...updates };
  // Under-18 safety guard: disallow fat-loss goal
  if (isUnder18(appState.profile) && appState.profile.goal === "lose_fat") {
    appState.profile.goal = "general_fitness";
  }
  notifyState();

  if (db && appState.user) {
    await setDoc(
      doc(db, "users", appState.user.uid),
      {
        displayName: appState.profile.displayName,
        units: appState.profile.units,
        theme: appState.profile.theme,
        profile: appState.profile,
        updatedAt: serverTimestamp()
      },
      { merge: true }
    );
  }
}

export async function savePlanSettings(updates) {
  appState.planSettings = { ...appState.planSettings, ...updates };
  notifyState();

  if (db && appState.user) {
    await setDoc(
      doc(db, "users", appState.user.uid),
      {
        planSettings: appState.planSettings,
        updatedAt: serverTimestamp()
      },
      { merge: true }
    );
  }
}

export async function updateWaterLog(deltaMl, dateKey = getTodayKey()) {
  const current = Number(appState.waterLogs[dateKey] || 0);
  const next = Math.max(0, Math.min(10000, current + deltaMl));
  appState.waterLogs = { ...appState.waterLogs, [dateKey]: next };
  notifyState();

  if (db && appState.user) {
    await setDoc(
      doc(db, "users", appState.user.uid),
      {
        waterLogs: appState.waterLogs,
        updatedAt: serverTimestamp()
      },
      { merge: true }
    );
  }
  return next;
}

export async function addWorkoutLog(entry) {
  const newLog = {
    ...entry,
    createdAtMs: Date.now()
  };

  // Detect PRs (Epley 1RM or max weight)
  const prsHit = [];
  const nextPRs = { ...appState.personalRecords };

  for (const ex of newLog.exercises || []) {
    let bestSetWeight = 0;
    let bestSet1RM = 0;
    for (const s of ex.sets || []) {
      const w = Number(s.weightKg) || 0;
      const r = Number(s.reps) || 0;
      if (w > 0 && r > 0) {
        const est1RM = r === 1 ? w : w * (1 + r / 30);
        if (w > bestSetWeight) bestSetWeight = w;
        if (est1RM > bestSet1RM) bestSet1RM = est1RM;
      }
    }

    if (bestSetWeight > 0) {
      const prev = nextPRs[ex.exerciseId];
      if (!prev || bestSet1RM > prev.best1RMKg + 0.25 || bestSetWeight > prev.maxWeightKg + 0.25) {
        nextPRs[ex.exerciseId] = {
          maxWeightKg: Math.max(bestSetWeight, prev?.maxWeightKg || 0),
          best1RMKg: Math.max(bestSet1RM, prev?.best1RMKg || 0),
          date: newLog.date
        };
        prsHit.push({
          exerciseId: ex.exerciseId,
          name: ex.name,
          best1RMKg: nextPRs[ex.exerciseId].best1RMKg,
          maxWeightKg: nextPRs[ex.exerciseId].maxWeightKg
        });
      }
    }
  }

  newLog.prs = prsHit;
  appState.personalRecords = nextPRs;

  const tempId = `local_${Date.now()}`;
  const optimistic = { id: tempId, ...newLog };
  appState.workoutLogs = [optimistic, ...appState.workoutLogs];
  notifyState();

  if (db && appState.user) {
    const docRef = await addDoc(collection(db, "users", appState.user.uid, "logs"), newLog);
    appState.workoutLogs = appState.workoutLogs.map((l) => (l.id === tempId ? { ...l, id: docRef.id } : l));
    await setDoc(
      doc(db, "users", appState.user.uid),
      { personalRecords: appState.personalRecords, updatedAt: serverTimestamp() },
      { merge: true }
    );
    notifyState();
  }

  return { log: optimistic, prsHit };
}

export async function addWeightLog(weightKg, date = getTodayKey()) {
  const entry = { date, weightKg: Number(weightKg) };
  const existingIdx = appState.weightLogs.findIndex((w) => w.date === date);

  if (existingIdx >= 0) {
    const existing = appState.weightLogs[existingIdx];
    appState.weightLogs[existingIdx] = { ...existing, weightKg: entry.weightKg };
    appState.profile = { ...appState.profile, weightKg: entry.weightKg };
    notifyState();
    if (db && appState.user && existing.id && !existing.id.startsWith("local_")) {
      await setDoc(doc(db, "users", appState.user.uid, "weights", existing.id), entry, { merge: true });
    }
  } else {
    const tempId = `local_${Date.now()}`;
    appState.weightLogs = [...appState.weightLogs, { id: tempId, ...entry }].sort((a, b) =>
      a.date.localeCompare(b.date)
    );
    appState.profile = { ...appState.profile, weightKg: entry.weightKg };
    notifyState();
    if (db && appState.user) {
      const ref = await addDoc(collection(db, "users", appState.user.uid, "weights"), entry);
      appState.weightLogs = appState.weightLogs.map((w) => (w.id === tempId ? { ...w, id: ref.id } : w));
    }
  }

  await saveProfile({ weightKg: entry.weightKg });
}

export function exportUserDataJSON() {
  const payload = {
    exportedAt: new Date().toISOString(),
    profile: appState.profile,
    planSettings: appState.planSettings,
    waterLogs: appState.waterLogs,
    workoutLogs: appState.workoutLogs,
    weightLogs: appState.weightLogs,
    personalRecords: appState.personalRecords
  };
  return JSON.stringify(payload, null, 2);
}

export async function resetAllUserData() {
  const uid = appState.user?.uid;
  appState.profile = {
    ...getDefaultProfile(),
    displayName: appState.user?.displayName || "Athlete"
  };
  appState.planSettings = getDefaultPlanSettings();
  appState.waterLogs = {};
  appState.workoutLogs = [];
  appState.weightLogs = [];
  appState.personalRecords = {};
  notifyState();

  if (db && uid) {
    for (const sub of ["logs", "weights", "workouts", "achievements"]) {
      const snap = await getDocs(collection(db, "users", uid, sub));
      await Promise.all(snap.docs.map((d) => deleteDoc(d.ref)));
    }
    await setDoc(
      doc(db, "users", uid),
      {
        displayName: appState.profile.displayName,
        units: appState.profile.units,
        theme: appState.profile.theme,
        profile: appState.profile,
        planSettings: appState.planSettings,
        waterLogs: {},
        personalRecords: {},
        updatedAt: serverTimestamp()
      },
      { merge: true }
    );
  }
}
