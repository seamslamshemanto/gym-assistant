// Gym Assistant — Main Entry Point (Auth Gate, Router, All 9 Pages, Swipe & PWA)

import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/11.4.0/firebase-auth.js";
import { auth, isFirebaseConfigured } from "./js/firebase-config.js";
import {
  signUpWithEmail,
  signInWithEmail,
  signInWithGoogle,
  sendPasswordReset,
  resendVerificationEmail,
  refreshCurrentUser,
  signOutUser,
  deleteUserAccount,
  mapAuthError
} from "./js/auth.js";
import { loadUserData, clearUserData, saveProfile } from "./js/state.js";
import { renderDashboard } from "./js/dashboard.js";
import { renderProfile } from "./js/profile.js";
import { renderCalculators } from "./js/calculators.js";
import { renderPlanner } from "./js/planner.js";
import { renderLibrary } from "./js/library.js";
import { renderWorkoutLog, setDraftWorkoutFromPlan } from "./js/workout-log.js";
import { renderProgress } from "./js/progress.js";
import { renderTimer } from "./js/timer.js";
import { renderAchievements } from "./js/achievements.js";

const PAGE_ORDER = [
  "dashboard",
  "planner",
  "log",
  "library",
  "calculators",
  "progress",
  "timer",
  "achievements",
  "profile"
];

const PAGE_TITLES = {
  dashboard: "Dashboard",
  planner: "Workout Planner",
  log: "Workout Log",
  library: "Exercise Library",
  calculators: "Calculators",
  progress: "Progress",
  timer: "Timer",
  achievements: "Achievements",
  profile: "Profile & Settings"
};

let currentPage = "dashboard";
let deferredInstallPrompt = null;

const appLoader = document.getElementById("app-loader");
const authView = document.getElementById("auth-view");
const appShell = document.getElementById("app-shell");
const configWarning = document.getElementById("config-warning");
const authAlert = document.getElementById("auth-alert");
const pageTitleEl = document.getElementById("page-title");
const offlineBadge = document.getElementById("offline-badge");

const loginForm = document.getElementById("login-form");
const signupForm = document.getElementById("signup-form");
const resetForm = document.getElementById("reset-form");
const googleBtn = document.getElementById("google-signin-btn");
const verifyBanner = document.getElementById("verify-banner");

const deleteModal = document.getElementById("delete-modal");
const reauthField = document.getElementById("reauth-field");
const deleteReauthPassword = document.getElementById("delete-reauth-password");
const deleteModalAlert = document.getElementById("delete-modal-alert");
const confirmDeleteBtn = document.getElementById("confirm-delete-btn");
const moreModal = document.getElementById("more-modal");
const iosInstallModal = document.getElementById("ios-install-modal");

// Theme Management
function applyTheme(theme) {
  const resolved = theme === "light" ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", resolved);
  localStorage.setItem("ga_theme", resolved);
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute("content", resolved === "dark" ? "#0b0d11" : "#f6f4ef");
  }
}

async function toggleTheme() {
  const current = document.documentElement.getAttribute("data-theme") || "dark";
  const next = current === "dark" ? "light" : "dark";
  applyTheme(next);
  if (auth?.currentUser) {
    await saveProfile({ theme: next });
  }
}

applyTheme(localStorage.getItem("ga_theme") || "dark");
document.getElementById("auth-theme-toggle")?.addEventListener("click", toggleTheme);
document.getElementById("app-theme-toggle")?.addEventListener("click", toggleTheme);

// UI Helpers
function showToast(message) {
  const container = document.getElementById("toast-container");
  if (!container) return;
  const toast = document.createElement("div");
  toast.className = "toast";
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 3500);
}

function setButtonLoading(button, isLoading) {
  if (!button) return;
  button.disabled = isLoading;
  button.classList.toggle("is-loading", isLoading);
}

function showAuthAlert(type, message) {
  authAlert.className = `alert alert--${type}`;
  authAlert.textContent = message;
  authAlert.classList.remove("hidden");
  authAlert.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function clearAuthAlert() {
  authAlert.className = "alert hidden";
  authAlert.textContent = "";
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// Router & Page Rendering
function navigateTo(pageName) {
  if (!PAGE_ORDER.includes(pageName)) return;
  currentPage = pageName;
  moreModal?.classList.add("hidden");

  if (pageTitleEl) pageTitleEl.textContent = PAGE_TITLES[pageName] || "Gym Assistant";

  document.querySelectorAll(".page").forEach((sec) => {
    sec.classList.toggle("active", sec.id === `page-${pageName}`);
  });

  document.querySelectorAll("[data-page]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.page === pageName);
  });

  renderCurrentPage();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function handleStartWorkout(dayPlan) {
  setDraftWorkoutFromPlan(dayPlan);
  navigateTo("log");
}

function renderCurrentPage() {
  const container = document.getElementById(`page-${currentPage}`);
  if (!container) return;

  switch (currentPage) {
    case "dashboard":
      renderDashboard(container, { navigateTo, onStartWorkout: handleStartWorkout });
      break;
    case "planner":
      renderPlanner(container, { onStartWorkout: handleStartWorkout, showToast });
      break;
    case "log":
      renderWorkoutLog(container, { showToast });
      break;
    case "library":
      renderLibrary(container);
      break;
    case "calculators":
      renderCalculators(container);
      break;
    case "progress":
      renderProgress(container, { showToast });
      break;
    case "timer":
      renderTimer(container);
      break;
    case "achievements":
      renderAchievements(container);
      break;
    case "profile":
      renderProfile(container, {
        onOpenDeleteModal: openDeleteModal,
        onResendVerify: handleResendVerify,
        onRefreshVerify: handleRefreshVerify,
        showToast
      });
      break;
  }
}

document.querySelectorAll("[data-page]").forEach((btn) => {
  btn.addEventListener("click", () => navigateTo(btn.dataset.page));
});

document.getElementById("mobile-more-btn")?.addEventListener("click", () => {
  moreModal?.classList.remove("hidden");
});

document.querySelectorAll("[data-close-modal]").forEach((el) => {
  el.addEventListener("click", () => {
    document.getElementById(el.dataset.closeModal)?.classList.add("hidden");
  });
});

// Swipe gestures for mobile page transitions
let touchStartX = 0;
let touchStartY = 0;
const swipeArea = document.getElementById("swipe-area");

swipeArea?.addEventListener(
  "touchstart",
  (e) => {
    if (e.target.closest("input, select, textarea, button")) return;
    touchStartX = e.changedTouches[0].clientX;
    touchStartY = e.changedTouches[0].clientY;
  },
  { passive: true }
);

swipeArea?.addEventListener(
  "touchend",
  (e) => {
    if (!touchStartX) return;
    const dx = e.changedTouches[0].clientX - touchStartX;
    const dy = e.changedTouches[0].clientY - touchStartY;
    touchStartX = 0;
    if (Math.abs(dx) > 65 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      const idx = PAGE_ORDER.indexOf(currentPage);
      if (dx < 0 && idx < PAGE_ORDER.length - 1) navigateTo(PAGE_ORDER[idx + 1]);
      if (dx > 0 && idx > 0) navigateTo(PAGE_ORDER[idx - 1]);
    }
  },
  { passive: true }
);

// Auth Tabs & Show/Hide Password
function switchAuthTab(tabName) {
  clearAuthAlert();
  document.querySelectorAll("[data-auth-tab]").forEach((btn) => {
    const active = btn.dataset.authTab === tabName;
    btn.classList.toggle("active", active);
    btn.setAttribute("aria-selected", String(active));
  });
  loginForm.classList.toggle("hidden", tabName !== "login");
  signupForm.classList.toggle("hidden", tabName !== "signup");
  resetForm.classList.toggle("hidden", tabName !== "reset");
}

document.querySelectorAll("[data-auth-tab]").forEach((btn) => {
  btn.addEventListener("click", () => switchAuthTab(btn.dataset.authTab));
});

document.querySelectorAll("[data-switch-tab]").forEach((btn) => {
  btn.addEventListener("click", () => switchAuthTab(btn.dataset.switchTab));
});

document.querySelectorAll("[data-toggle-pw]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const input = document.getElementById(btn.dataset.togglePw);
    if (!input) return;
    const show = input.type === "password";
    input.type = show ? "text" : "password";
    btn.setAttribute("aria-pressed", String(show));
    btn.setAttribute("aria-label", show ? "Hide password" : "Show password");
  });
});

// Auth Form Submissions
function guardFirebaseReady() {
  if (!isFirebaseConfigured() || !auth) {
    showAuthAlert("error", "Firebase is not configured yet. Paste your config in js/firebase-config.js.");
    return false;
  }
  return true;
}

loginForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  clearAuthAlert();
  if (!guardFirebaseReady()) return;

  const email = document.getElementById("login-email").value.trim();
  const password = document.getElementById("login-password").value;
  if (!isValidEmail(email)) return showAuthAlert("error", "Please enter a valid email address.");
  if (!password) return showAuthAlert("error", "Please enter your password.");

  const submitBtn = loginForm.querySelector('button[type="submit"]');
  setButtonLoading(submitBtn, true);
  try {
    await signInWithEmail(email, password);
    loginForm.reset();
    showToast("Signed in successfully.");
  } catch (err) {
    showAuthAlert("error", mapAuthError(err));
  } finally {
    setButtonLoading(submitBtn, false);
  }
});

signupForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  clearAuthAlert();
  if (!guardFirebaseReady()) return;

  const name = document.getElementById("signup-name").value.trim();
  const email = document.getElementById("signup-email").value.trim();
  const password = document.getElementById("signup-password").value;
  const confirm = document.getElementById("signup-confirm").value;

  if (name.length < 2) return showAuthAlert("error", "Please enter your name (at least 2 characters).");
  if (!isValidEmail(email)) return showAuthAlert("error", "Please enter a valid email address.");
  if (password.length < 6) return showAuthAlert("error", "Password must be at least 6 characters long.");
  if (password !== confirm) return showAuthAlert("error", "Passwords do not match.");

  const submitBtn = signupForm.querySelector('button[type="submit"]');
  setButtonLoading(submitBtn, true);
  try {
    await signUpWithEmail(name, email, password);
    signupForm.reset();
    showToast("Account created! Verification email sent.");
  } catch (err) {
    showAuthAlert("error", mapAuthError(err));
  } finally {
    setButtonLoading(submitBtn, false);
  }
});

resetForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  clearAuthAlert();
  if (!guardFirebaseReady()) return;

  const email = document.getElementById("reset-email").value.trim();
  if (!isValidEmail(email)) return showAuthAlert("error", "Please enter a valid email address.");

  const submitBtn = resetForm.querySelector('button[type="submit"]');
  setButtonLoading(submitBtn, true);
  try {
    await sendPasswordReset(email);
    showAuthAlert("success", "Password reset email sent. Check your inbox.");
  } catch (err) {
    showAuthAlert("error", mapAuthError(err));
  } finally {
    setButtonLoading(submitBtn, false);
  }
});

googleBtn.addEventListener("click", async () => {
  clearAuthAlert();
  if (!guardFirebaseReady()) return;

  setButtonLoading(googleBtn, true);
  try {
    await signInWithGoogle();
    showToast("Signed in with Google.");
  } catch (err) {
    showAuthAlert("error", mapAuthError(err));
  } finally {
    setButtonLoading(googleBtn, false);
  }
});

// Verification, Sign Out, Delete Account
async function handleResendVerify() {
  try {
    await resendVerificationEmail();
    showToast("Verification email sent. Check your inbox.");
  } catch (err) {
    showToast(mapAuthError(err));
  }
}

async function handleRefreshVerify() {
  try {
    const user = await refreshCurrentUser();
    if (user) {
      verifyBanner.classList.toggle("hidden", Boolean(user.emailVerified));
      showToast(user.emailVerified ? "Email verified!" : "Not verified yet — check your inbox.");
      if (currentPage === "profile") renderCurrentPage();
    }
  } catch (err) {
    showToast(mapAuthError(err));
  }
}

document.getElementById("resend-verify-btn")?.addEventListener("click", handleResendVerify);
document.getElementById("refresh-verify-btn")?.addEventListener("click", handleRefreshVerify);

async function handleSignOut() {
  try {
    await signOutUser();
    showToast("Signed out.");
  } catch (err) {
    showToast(mapAuthError(err));
  }
}

document.getElementById("sidebar-signout-btn")?.addEventListener("click", handleSignOut);
document.getElementById("topbar-signout-btn")?.addEventListener("click", handleSignOut);

function openDeleteModal() {
  reauthField.classList.add("hidden");
  deleteReauthPassword.value = "";
  deleteModalAlert.classList.add("hidden");
  deleteModal.classList.remove("hidden");
}

confirmDeleteBtn?.addEventListener("click", async () => {
  deleteModalAlert.classList.add("hidden");
  setButtonLoading(confirmDeleteBtn, true);
  try {
    const password = !reauthField.classList.contains("hidden") ? deleteReauthPassword.value : "";
    const result = await deleteUserAccount(password);
    if (result?.needsReauth) {
      reauthField.classList.remove("hidden");
      deleteModalAlert.textContent = "Please enter your current password to confirm account deletion.";
      deleteModalAlert.classList.remove("hidden");
      deleteReauthPassword.focus();
      return;
    }
    deleteModal.classList.add("hidden");
    showToast("Your account and saved data have been deleted.");
  } catch (err) {
    deleteModalAlert.textContent = mapAuthError(err);
    deleteModalAlert.classList.remove("hidden");
  } finally {
    setButtonLoading(confirmDeleteBtn, false);
  }
});

// PWA: Service Worker, Install Prompt, iPhone Instructions, Offline Status
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch((err) => {
      console.warn("Service worker registration failed:", err);
    });
  });
}

const installBtn = document.getElementById("install-app-btn");
const iosInstallBtn = document.getElementById("ios-install-btn");

window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
  installBtn?.classList.remove("hidden");
});

installBtn?.addEventListener("click", async () => {
  if (!deferredInstallPrompt) return;
  deferredInstallPrompt.prompt();
  await deferredInstallPrompt.userChoice;
  deferredInstallPrompt = null;
  installBtn.classList.add("hidden");
});

const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
const isStandalone = window.matchMedia("(display-mode: standalone)").matches || navigator.standalone;
if (isIos && !isStandalone) {
  iosInstallBtn?.classList.remove("hidden");
}

iosInstallBtn?.addEventListener("click", () => {
  iosInstallModal?.classList.remove("hidden");
});

function updateOnlineStatus() {
  const offline = !navigator.onLine;
  offlineBadge?.classList.toggle("hidden", !offline);
}

window.addEventListener("online", () => {
  updateOnlineStatus();
  showToast("Back online — syncing data.");
});
window.addEventListener("offline", updateOnlineStatus);
updateOnlineStatus();

// Auth State Gate
if (!isFirebaseConfigured() || !auth) {
  configWarning.classList.remove("hidden");
  appLoader.classList.add("hidden");
  authView.classList.remove("hidden");
  appShell.classList.add("hidden");
} else {
  onAuthStateChanged(auth, async (user) => {
    if (user) {
      await loadUserData(user);
      appLoader.classList.add("hidden");
      authView.classList.add("hidden");
      appShell.classList.remove("hidden");
      verifyBanner.classList.toggle("hidden", Boolean(user.emailVerified));
      navigateTo(currentPage || "dashboard");
    } else {
      clearUserData();
      appLoader.classList.add("hidden");
      appShell.classList.add("hidden");
      authView.classList.remove("hidden");
    }
  });
}
