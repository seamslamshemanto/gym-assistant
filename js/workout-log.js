// Workout Log page: log sets, reps, and weight with automatic PR detection and celebration.

import { appState, addWorkoutLog, getTodayKey } from "./state.js";
import { EXERCISES, getExerciseById } from "./exercise-data.js";
import { parseWeightToKg, displayWeightValue, formatWeight } from "./units.js";

let draftSession = null;

export function setDraftWorkoutFromPlan(dayPlan) {
  if (!dayPlan || dayPlan.isRestDay) return;
  draftSession = {
    title: dayPlan.title || "Training Session",
    date: getTodayKey(),
    exercises: dayPlan.exercises.map((ex) => ({
      exerciseId: ex.exerciseId,
      name: ex.name,
      sets: Array.from({ length: ex.sets || 3 }, () => ({
        reps: 10,
        weight: ""
      }))
    }))
  };
}

function ensureDraft() {
  if (!draftSession) {
    draftSession = {
      title: "Custom Workout",
      date: getTodayKey(),
      exercises: [
        {
          exerciseId: EXERCISES[0].id,
          name: EXERCISES[0].name,
          sets: [{ reps: 10, weight: "" }]
        }
      ]
    };
  }
  return draftSession;
}

function triggerPRCelebration(prsHit, showToast) {
  const names = prsHit.map((p) => p.name).join(", ");
  showToast?.(`New Personal Record: ${names}!`);

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const burst = document.createElement("div");
  burst.className = "pr-celebration";
  burst.setAttribute("aria-hidden", "true");
  burst.innerHTML = Array.from({ length: 14 }, (_, i) => `<span style="--i:${i}"></span>`).join("");
  document.body.appendChild(burst);
  setTimeout(() => burst.remove(), 1400);
}

export function renderWorkoutLog(container, { showToast }) {
  if (!container) return;
  const units = appState.profile.units || "metric";
  const unitW = units === "imperial" ? "lb" : "kg";
  const draft = ensureDraft();

  container.innerHTML = `
    <div class="page-head">
      <div>
        <h2>Workout Log</h2>
        <p class="muted-text">Record your sets, reps, and weight. Personal records are highlighted automatically.</p>
      </div>
    </div>

    <div class="grid-two">
      <!-- Active Logger -->
      <article class="glass-card card">
        <div class="card-header">
          <h3>Log Session</h3>
          <span class="badge badge--accent">${unitW.toUpperCase()}</span>
        </div>

        <div class="field-grid">
          <div class="field">
            <label for="log-title">Session Title</label>
            <input id="log-title" type="text" value="${draft.title}" />
          </div>
          <div class="field">
            <label for="log-date">Date</label>
            <input id="log-date" type="date" value="${draft.date}" />
          </div>
        </div>

        <div id="draft-exercises" class="draft-exercises">
          ${draft.exercises
            .map(
              (ex, exIdx) => `
              <div class="draft-ex-card" data-ex-idx="${exIdx}">
                <div class="card-header">
                  <strong>${ex.name}</strong>
                  <button type="button" class="btn btn--ghost btn--sm remove-ex-btn" data-ex-idx="${exIdx}">Remove</button>
                </div>
                <div class="sets-table">
                  ${ex.sets
                    .map(
                      (s, setIdx) => `
                      <div class="set-row">
                        <span class="muted-text">Set ${setIdx + 1}</span>
                        <input
                          type="number"
                          min="1"
                          max="100"
                          placeholder="Reps"
                          class="set-reps-input"
                          data-ex="${exIdx}"
                          data-set="${setIdx}"
                          value="${s.reps}"
                          aria-label="Reps for set ${setIdx + 1}"
                        />
                        <input
                          type="number"
                          min="0"
                          step="0.5"
                          placeholder="Weight (${unitW})"
                          class="set-weight-input"
                          data-ex="${exIdx}"
                          data-set="${setIdx}"
                          value="${s.weight}"
                          aria-label="Weight in ${unitW} for set ${setIdx + 1}"
                        />
                      </div>
                    `
                    )
                    .join("")}
                </div>
                <button type="button" class="btn btn--ghost btn--sm add-set-btn" data-ex-idx="${exIdx}">+ Add Set</button>
              </div>
            `
            )
            .join("")}
        </div>

        <div class="field-grid">
          <select id="add-ex-select" aria-label="Choose exercise to add">
            ${EXERCISES.map((e) => `<option value="${e.id}">${e.name} (${e.muscle})</option>`).join("")}
          </select>
          <button id="add-ex-btn" type="button" class="btn btn--secondary btn--sm">+ Add Exercise</button>
        </div>

        <div id="log-alert" class="alert alert--error hidden" role="alert"></div>
        <button id="save-workout-btn" type="button" class="btn btn--primary">Save Workout</button>
      </article>

      <!-- Workout History -->
      <article class="glass-card card">
        <div class="card-header">
          <h3>Recent Workouts</h3>
          <span class="muted-text">${appState.workoutLogs.length} total</span>
        </div>

        ${
          !appState.workoutLogs.length
            ? `<p class="muted-text">No workouts logged yet. Save your first session to track volume and personal records.</p>`
            : `<div class="history-list">
                ${appState.workoutLogs
                  .slice(0, 12)
                  .map(
                    (log) => `
                    <div class="history-item">
                      <div class="card-header">
                        <strong>${log.title || "Workout"}</strong>
                        <span class="muted-text">${log.date}</span>
                      </div>
                      <div class="muted-text">
                        ${(log.exercises || []).length} exercises · Volume: ${formatWeight(log.totalVolumeKg || 0, units, 0)}
                      </div>
                      ${
                        log.prs?.length
                          ? `<div class="macro-pills">
                              ${log.prs
                                .map(
                                  (pr) =>
                                    `<span class="badge badge--accent">PR · ${pr.name} (${displayWeightValue(pr.maxWeightKg, units, 1)} ${unitW})</span>`
                                )
                                .join("")}
                            </div>`
                          : ""
                      }
                    </div>
                  `
                  )
                  .join("")}
              </div>`
        }
      </article>
    </div>
  `;

  document.getElementById("log-title")?.addEventListener("input", (e) => {
    draftSession.title = e.target.value;
  });
  document.getElementById("log-date")?.addEventListener("change", (e) => {
    draftSession.date = e.target.value;
  });

  container.querySelectorAll(".set-reps-input").forEach((inp) => {
    inp.addEventListener("input", () => {
      draftSession.exercises[Number(inp.dataset.ex)].sets[Number(inp.dataset.set)].reps = inp.value;
    });
  });

  container.querySelectorAll(".set-weight-input").forEach((inp) => {
    inp.addEventListener("input", () => {
      draftSession.exercises[Number(inp.dataset.ex)].sets[Number(inp.dataset.set)].weight = inp.value;
    });
  });

  container.querySelectorAll(".add-set-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const ex = draftSession.exercises[Number(btn.dataset.exIdx)];
      const last = ex.sets[ex.sets.length - 1] || { reps: 10, weight: "" };
      ex.sets.push({ reps: last.reps, weight: last.weight });
      renderWorkoutLog(container, { showToast });
    });
  });

  container.querySelectorAll(".remove-ex-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      draftSession.exercises.splice(Number(btn.dataset.exIdx), 1);
      renderWorkoutLog(container, { showToast });
    });
  });

  document.getElementById("add-ex-btn")?.addEventListener("click", () => {
    const id = document.getElementById("add-ex-select").value;
    const ex = getExerciseById(id);
    if (!ex) return;
    draftSession.exercises.push({
      exerciseId: ex.id,
      name: ex.name,
      sets: [{ reps: 10, weight: "" }]
    });
    renderWorkoutLog(container, { showToast });
  });

  document.getElementById("save-workout-btn")?.addEventListener("click", async () => {
    const alertEl = document.getElementById("log-alert");
    alertEl.classList.add("hidden");

    if (!draftSession.exercises.length) {
      alertEl.textContent = "Add at least one exercise before saving.";
      alertEl.classList.remove("hidden");
      return;
    }

    let totalVolumeKg = 0;
    const cleanedExercises = [];

    for (const ex of draftSession.exercises) {
      const validSets = [];
      for (const s of ex.sets) {
        const reps = Number(s.reps);
        const wRaw = s.weight === "" ? 0 : Number(s.weight);
        if (!(reps >= 1 && reps <= 200) || wRaw < 0 || Number.isNaN(wRaw)) {
          alertEl.textContent = `Check reps and weight for ${ex.name}.`;
          alertEl.classList.remove("hidden");
          return;
        }
        const weightKg = wRaw > 0 ? parseWeightToKg(wRaw, units) : 0;
        totalVolumeKg += reps * weightKg;
        validSets.push({ reps, weightKg });
      }
      cleanedExercises.push({
        exerciseId: ex.exerciseId,
        name: ex.name,
        sets: validSets
      });
    }

    const { prsHit } = await addWorkoutLog({
      title: draftSession.title.trim() || "Training Session",
      date: draftSession.date || getTodayKey(),
      exercises: cleanedExercises,
      totalVolumeKg: Math.round(totalVolumeKg)
    });

    draftSession = null;
    if (prsHit.length) {
      triggerPRCelebration(prsHit, showToast);
    } else {
      showToast?.("Workout logged!");
    }
    renderWorkoutLog(container, { showToast });
  });
}
