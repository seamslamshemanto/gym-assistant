// Profile & Settings page: units (kg/cm vs lb/ft-in), under-18 safety guard,
// data export, data reset, email verification, and account deletion.

import {
  appState,
  saveProfile,
  exportUserDataJSON,
  resetAllUserData,
  isUnder18
} from "./state.js";
import { cmToFtIn, ftInToCm, displayWeightValue, parseWeightToKg } from "./units.js";

export function renderProfile(container, { onOpenDeleteModal, onResendVerify, onRefreshVerify, showToast }) {
  if (!container) return;
  const p = appState.profile;
  const user = appState.user;
  const units = p.units || "metric";
  const under18 = isUnder18(p);
  const { feet, inches } = cmToFtIn(p.heightCm || 175);
  const weightVal = displayWeightValue(p.weightKg || 75, units, 1);

  container.innerHTML = `
    <div class="page-head">
      <div>
        <h2>Profile &amp; Settings</h2>
        <p class="muted-text">Personalize your measurements, goals, and account preferences.</p>
      </div>
    </div>

    ${
      under18
        ? `<div class="alert alert--warning">
            <div>
              <strong>Under-18 Guidance:</strong> Weight-loss goals and calorie/macro targets are hidden for athletes under 18. Please talk with a doctor, parent, or qualified coach before making major nutrition or training changes.
            </div>
          </div>`
        : ""
    }

    <div class="grid-two">
      <article class="glass-card card">
        <div class="card-header"><h3>Body &amp; Training Profile</h3></div>
        <form id="profile-form" class="auth-form" novalidate>
          <div class="field-grid">
            <div class="field">
              <label for="prof-name">Display Name</label>
              <input id="prof-name" type="text" value="${p.displayName || ""}" required />
            </div>
            <div class="field">
              <label for="prof-units">Units</label>
              <select id="prof-units">
                <option value="metric" ${units === "metric" ? "selected" : ""}>Metric (kg / cm)</option>
                <option value="imperial" ${units === "imperial" ? "selected" : ""}>Imperial (lb / ft-in)</option>
              </select>
            </div>
          </div>

          <div class="field-grid">
            <div class="field">
              <label for="prof-age">Age</label>
              <input id="prof-age" type="number" min="10" max="110" value="${p.age}" required />
            </div>
            <div class="field">
              <label for="prof-sex">Sex</label>
              <select id="prof-sex">
                <option value="male" ${p.sex === "male" ? "selected" : ""}>Male</option>
                <option value="female" ${p.sex === "female" ? "selected" : ""}>Female</option>
              </select>
            </div>
          </div>

          <div class="field-grid">
            <div class="field">
              <label for="prof-weight">Weight (${units === "imperial" ? "lb" : "kg"})</label>
              <input id="prof-weight" type="number" step="0.1" min="20" max="500" value="${weightVal}" required />
            </div>
            ${
              units === "imperial"
                ? `<div class="field">
                    <label for="prof-ft">Height (ft / in)</label>
                    <div class="inline-pair">
                      <input id="prof-ft" type="number" min="3" max="8" value="${feet}" aria-label="Feet" required />
                      <input id="prof-in" type="number" min="0" max="11" value="${inches}" aria-label="Inches" required />
                    </div>
                  </div>`
                : `<div class="field">
                    <label for="prof-cm">Height (cm)</label>
                    <input id="prof-cm" type="number" min="90" max="250" value="${Math.round(p.heightCm)}" required />
                  </div>`
            }
          </div>

          <div class="field-grid">
            <div class="field">
              <label for="prof-activity">Activity Level</label>
              <select id="prof-activity">
                <option value="sedentary" ${p.activityLevel === "sedentary" ? "selected" : ""}>Sedentary</option>
                <option value="light" ${p.activityLevel === "light" ? "selected" : ""}>Light</option>
                <option value="moderate" ${p.activityLevel === "moderate" ? "selected" : ""}>Moderate</option>
                <option value="active" ${p.activityLevel === "active" ? "selected" : ""}>Active</option>
                <option value="very_active" ${p.activityLevel === "very_active" ? "selected" : ""}>Very Active</option>
              </select>
            </div>
            <div class="field">
              <label for="prof-exp">Experience</label>
              <select id="prof-exp">
                <option value="beginner" ${p.experience === "beginner" ? "selected" : ""}>Beginner</option>
                <option value="intermediate" ${p.experience === "intermediate" ? "selected" : ""}>Intermediate</option>
                <option value="advanced" ${p.experience === "advanced" ? "selected" : ""}>Advanced</option>
              </select>
            </div>
          </div>

          <div class="field">
            <label for="prof-goal">Goal</label>
            <select id="prof-goal">
              <option value="general_fitness" ${p.goal === "general_fitness" ? "selected" : ""}>General Fitness</option>
              <option value="build_muscle" ${p.goal === "build_muscle" ? "selected" : ""}>Build Muscle</option>
              <option value="strength" ${p.goal === "strength" ? "selected" : ""}>Strength</option>
              ${
                !under18
                  ? `<option value="lose_fat" ${p.goal === "lose_fat" ? "selected" : ""}>Lose Fat</option>`
                  : ""
              }
            </select>
          </div>

          <div id="profile-alert" class="alert alert--error hidden" role="alert"></div>
          <button type="submit" class="btn btn--primary">Save Profile</button>
        </form>
      </article>

      <article class="glass-card card">
        <div class="card-header">
          <h3>Account &amp; Data</h3>
          <span class="badge ${user?.emailVerified ? "badge--success" : "badge--warning"}">
            ${user?.emailVerified ? "Verified" : "Unverified"}
          </span>
        </div>
        <dl class="info-list">
          <div class="info-row">
            <dt>Email</dt>
            <dd>${user?.email || "—"}</dd>
          </div>
          <div class="info-row">
            <dt>User ID</dt>
            <dd class="mono">${user?.uid || "—"}</dd>
          </div>
        </dl>

        ${
          !user?.emailVerified
            ? `<div class="stack-actions">
                <button id="prof-resend-verify" class="btn btn--secondary btn--sm" type="button">Resend Verification</button>
                <button id="prof-refresh-verify" class="btn btn--ghost btn--sm" type="button">I Verified It</button>
              </div>`
            : ""
        }

        <div class="stack-actions" style="margin-top:8px;">
          <button id="export-data-btn" class="btn btn--secondary" type="button">Export Data (JSON)</button>
          <button id="reset-data-btn" class="btn btn--ghost" type="button">Reset Training Data</button>
          <button id="prof-delete-account-btn" class="btn btn--danger" type="button">Delete Account &amp; Data</button>
        </div>
      </article>
    </div>
  `;

  document.getElementById("prof-units")?.addEventListener("change", async (e) => {
    await saveProfile({ units: e.target.value });
    renderProfile(container, { onOpenDeleteModal, onResendVerify, onRefreshVerify, showToast });
  });

  document.getElementById("profile-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const alertEl = document.getElementById("profile-alert");
    alertEl.classList.add("hidden");

    const displayName = document.getElementById("prof-name").value.trim();
    const selectedUnits = document.getElementById("prof-units").value;
    const age = Number(document.getElementById("prof-age").value);
    const sex = document.getElementById("prof-sex").value;
    const weightKg = parseWeightToKg(document.getElementById("prof-weight").value, selectedUnits);

    let heightCm;
    if (selectedUnits === "imperial") {
      const ft = Number(document.getElementById("prof-ft").value);
      const inc = Number(document.getElementById("prof-in").value);
      heightCm = ft >= 2 && inc >= 0 && inc <= 11 ? ftInToCm(ft, inc) : NaN;
    } else {
      heightCm = Number(document.getElementById("prof-cm").value);
    }

    if (displayName.length < 2 || !(age >= 10 && age <= 110) || !(weightKg > 20) || !(heightCm > 90 && heightCm < 250)) {
      alertEl.textContent = "Please enter valid name, age (10–110), height, and weight.";
      alertEl.classList.remove("hidden");
      return;
    }

    await saveProfile({
      displayName,
      units: selectedUnits,
      age,
      sex,
      weightKg,
      heightCm,
      activityLevel: document.getElementById("prof-activity").value,
      experience: document.getElementById("prof-exp").value,
      goal: document.getElementById("prof-goal").value,
      waterGoalMl: Math.round(weightKg * 35)
    });

    showToast?.("Profile saved.");
    renderProfile(container, { onOpenDeleteModal, onResendVerify, onRefreshVerify, showToast });
  });

  document.getElementById("export-data-btn")?.addEventListener("click", () => {
    const json = exportUserDataJSON();
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `gym-assistant-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast?.("Data exported as JSON.");
  });

  document.getElementById("reset-data-btn")?.addEventListener("click", async () => {
    if (!window.confirm("Reset all workouts, weight logs, water history, and PRs? Your login stays active.")) {
      return;
    }
    await resetAllUserData();
    showToast?.("Training data has been reset.");
    renderProfile(container, { onOpenDeleteModal, onResendVerify, onRefreshVerify, showToast });
  });

  document.getElementById("prof-delete-account-btn")?.addEventListener("click", onOpenDeleteModal);
  document.getElementById("prof-resend-verify")?.addEventListener("click", onResendVerify);
  document.getElementById("prof-refresh-verify")?.addEventListener("click", onRefreshVerify);
}
