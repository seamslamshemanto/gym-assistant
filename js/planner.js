// Weekly workout planner + rest-day-aware streak calculation.

import { appState, savePlanSettings, getTodayKey } from "./state.js";
import { getExerciseById, getAlternativeExercises } from "./exercise-data.js";

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

// Workout day indices (0=Sun..6=Sat) by daysPerWeek
const SCHEDULE_MAP = {
  2: [1, 4],
  3: [1, 3, 5],
  4: [1, 2, 4, 5],
  5: [1, 2, 3, 5, 6],
  6: [1, 2, 3, 4, 5, 6]
};

const TEMPLATES = {
  full_gym: {
    push: ["barbell_bench_press", "db_shoulder_press", "lateral_raise", "tricep_pushdown", "plank"],
    pull: ["lat_pulldown", "db_row", "db_bicep_curl", "dead_bug"],
    legs: ["barbell_back_squat", "romanian_deadlift", "reverse_lunge", "plank"],
    full: ["goblet_squat", "barbell_bench_press", "lat_pulldown", "db_shoulder_press", "plank"]
  },
  dumbbells_only: {
    push: ["db_bench_press", "db_shoulder_press", "lateral_raise", "bench_dip", "plank"],
    pull: ["db_row", "db_bicep_curl", "dead_bug"],
    legs: ["goblet_squat", "romanian_deadlift", "reverse_lunge", "plank"],
    full: ["goblet_squat", "db_bench_press", "db_row", "db_shoulder_press", "plank"]
  },
  bodyweight: {
    push: ["push_up", "pike_push_up", "bench_dip", "plank"],
    pull: ["inverted_row", "dead_bug", "plank"],
    legs: ["bodyweight_squat", "reverse_lunge", "dead_bug"],
    full: ["bodyweight_squat", "push_up", "inverted_row", "pike_push_up", "plank"]
  }
};

function getPrescription(goal, experience) {
  const expSets = experience === "beginner" ? 3 : experience === "intermediate" ? 4 : 4;
  if (goal === "strength") {
    return { sets: expSets, reps: "5–6", restSec: 120 };
  }
  if (goal === "build_muscle") {
    return { sets: expSets, reps: "8–12", restSec: 75 };
  }
  return { sets: expSets, reps: "10–12", restSec: 60 };
}

/**
 * Generates the 7-day weekly plan (Sun..Sat) with workout days & planned rest days.
 */
export function generateWeeklyPlan(settings = appState.planSettings) {
  const daysPerWeek = Math.min(6, Math.max(2, Number(settings.daysPerWeek) || 3));
  const equipment = TEMPLATES[settings.equipment] ? settings.equipment : "full_gym";
  const activeDays = SCHEDULE_MAP[daysPerWeek] || SCHEDULE_MAP[3];
  const rx = getPrescription(settings.goal, settings.experience);
  const swaps = settings.swaps || {};

  const splitCycle =
    daysPerWeek <= 3
      ? ["full", "full", "full"]
      : ["push", "pull", "legs", "push", "pull", "legs"];

  let sessionCursor = 0;

  return DAY_NAMES.map((dayName, dayIndex) => {
    const isWorkout = activeDays.includes(dayIndex);
    if (!isWorkout) {
      return {
        dayIndex,
        dayName,
        isRestDay: true,
        title: "Planned Rest & Recovery",
        exercises: []
      };
    }

    const focusKey = splitCycle[sessionCursor % splitCycle.length];
    sessionCursor += 1;
    const baseIds = TEMPLATES[equipment][focusKey] || TEMPLATES[equipment].full;
    const titleMap = {
      full: "Full Body Session",
      push: "Push (Chest, Shoulders, Triceps)",
      pull: "Pull (Back, Biceps, Core)",
      legs: "Lower Body & Core"
    };

    const exercises = baseIds.map((defaultId, exIdx) => {
      const swapKey = `${dayIndex}-${exIdx}`;
      const chosenId = swaps[swapKey] || defaultId;
      const ex = getExerciseById(chosenId) || getExerciseById(defaultId);
      return {
        swapKey,
        exerciseId: ex.id,
        name: ex.name,
        muscle: ex.muscle,
        sets: rx.sets,
        reps: rx.reps,
        restSec: rx.restSec
      };
    });

    return {
      dayIndex,
      dayName,
      isRestDay: false,
      title: titleMap[focusKey] || "Training Session",
      exercises
    };
  });
}

/**
 * Computes current streak (in days) counting planned rest days as valid!
 */
export function computeStreak(workoutLogs = appState.workoutLogs, planSettings = appState.planSettings) {
  const loggedDates = new Set((workoutLogs || []).map((l) => l.date));
  const plan = generateWeeklyPlan(planSettings);
  const today = new Date();
  let streak = 0;
  let hasAtLeastOneWorkout = false;

  for (let offset = 0; offset < 90; offset++) {
    const d = new Date(today);
    d.setDate(today.getDate() - offset);
    const key = getTodayKey(d);
    const dayPlan = plan[d.getDay()];

    if (loggedDates.has(key)) {
      streak += 1;
      hasAtLeastOneWorkout = true;
    } else if (dayPlan?.isRestDay) {
      // Planned rest days preserve streak, but don't create a streak with 0 workouts
      if (offset === 0 || hasAtLeastOneWorkout) {
        streak += 1;
      } else {
        break;
      }
    } else {
      // If today is a workout day and user hasn't logged yet, don't break yesterday's streak
      if (offset === 0) continue;
      break;
    }
  }

  return hasAtLeastOneWorkout ? streak : 0;
}

export function renderPlanner(container, { onStartWorkout, showToast }) {
  if (!container) return;
  const s = appState.planSettings;
  const plan = generateWeeklyPlan(s);
  const todayIndex = new Date().getDay();

  container.innerHTML = `
    <div class="page-head">
      <div>
        <h2>Weekly Workout Planner</h2>
        <p class="muted-text">Structured around your schedule. Swap any exercise to fit your preference.</p>
      </div>
    </div>

    <article class="glass-card card">
      <div class="field-grid field-grid--4">
        <div class="field">
          <label for="plan-goal">Goal</label>
          <select id="plan-goal">
            <option value="general_fitness" ${s.goal === "general_fitness" ? "selected" : ""}>General Fitness</option>
            <option value="build_muscle" ${s.goal === "build_muscle" ? "selected" : ""}>Build Muscle</option>
            <option value="strength" ${s.goal === "strength" ? "selected" : ""}>Strength</option>
          </select>
        </div>
        <div class="field">
          <label for="plan-exp">Experience</label>
          <select id="plan-exp">
            <option value="beginner" ${s.experience === "beginner" ? "selected" : ""}>Beginner</option>
            <option value="intermediate" ${s.experience === "intermediate" ? "selected" : ""}>Intermediate</option>
            <option value="advanced" ${s.experience === "advanced" ? "selected" : ""}>Advanced</option>
          </select>
        </div>
        <div class="field">
          <label for="plan-days">Days / Week</label>
          <select id="plan-days">
            ${[2, 3, 4, 5, 6].map((n) => `<option value="${n}" ${Number(s.daysPerWeek) === n ? "selected" : ""}>${n} Days</option>`).join("")}
          </select>
        </div>
        <div class="field">
          <label for="plan-equip">Equipment</label>
          <select id="plan-equip">
            <option value="full_gym" ${s.equipment === "full_gym" ? "selected" : ""}>Full Gym</option>
            <option value="dumbbells_only" ${s.equipment === "dumbbells_only" ? "selected" : ""}>Dumbbells Only</option>
            <option value="bodyweight" ${s.equipment === "bodyweight" ? "selected" : ""}>Bodyweight</option>
          </select>
        </div>
      </div>
    </article>

    <div class="planner-grid">
      ${plan
        .map((day) => {
          const isToday = day.dayIndex === todayIndex;
          return `
            <article class="glass-card card ${isToday ? "card--accent" : ""}">
              <div class="card-header">
                <div>
                  <span class="badge ${isToday ? "badge--accent" : ""}">${day.dayName}${isToday ? " · Today" : ""}</span>
                  <h3 style="margin-top:6px;">${day.title}</h3>
                </div>
                ${
                  !day.isRestDay
                    ? `<button class="btn btn--secondary btn--sm start-day-btn" data-day="${day.dayIndex}" type="button">Log Session</button>`
                    : `<span class="badge badge--success">Rest Day</span>`
                }
              </div>
              ${
                day.isRestDay
                  ? `<p class="muted-text">Light walking, stretching, and hydration. Planned rest days count toward your streak.</p>`
                  : `<ul class="plan-ex-list">
                      ${day.exercises
                        .map((ex) => {
                          const alts = getAlternativeExercises(ex.exerciseId, s.equipment);
                          return `
                            <li class="plan-ex-item">
                              <div>
                                <strong>${ex.name}</strong>
                                <div class="muted-text">${ex.sets} sets × ${ex.reps} reps · ${ex.restSec}s rest</div>
                              </div>
                              ${
                                alts.length
                                  ? `<select class="swap-select" data-swap-key="${ex.swapKey}" aria-label="Swap ${ex.name}">
                                      <option value="${ex.exerciseId}" selected>Swap...</option>
                                      ${alts.map((a) => `<option value="${a.id}">${a.name}</option>`).join("")}
                                    </select>`
                                  : ""
                              }
                            </li>
                          `;
                        })
                        .join("")}
                    </ul>`
              }
            </article>
          `;
        })
        .join("")}
    </div>
  `;

  const handlePlanChange = async () => {
    const updates = {
      goal: document.getElementById("plan-goal").value,
      experience: document.getElementById("plan-exp").value,
      daysPerWeek: Number(document.getElementById("plan-days").value),
      equipment: document.getElementById("plan-equip").value,
      swaps: {}
    };
    await savePlanSettings(updates);
    renderPlanner(container, { onStartWorkout, showToast });
    showToast?.("Workout plan updated.");
  };

  ["plan-goal", "plan-exp", "plan-days", "plan-equip"].forEach((id) => {
    document.getElementById(id)?.addEventListener("change", handlePlanChange);
  });

  container.querySelectorAll(".swap-select").forEach((sel) => {
    sel.addEventListener("change", async () => {
      const key = sel.dataset.swapKey;
      const nextSwaps = { ...(appState.planSettings.swaps || {}), [key]: sel.value };
      await savePlanSettings({ swaps: nextSwaps });
      renderPlanner(container, { onStartWorkout, showToast });
      showToast?.("Exercise swapped.");
    });
  });

  container.querySelectorAll(".start-day-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const day = plan[Number(btn.dataset.day)];
      onStartWorkout?.(day);
    });
  });
}
