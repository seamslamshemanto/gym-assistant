// Dashboard page: Today's workout, water progress ring, weekly activity, streak, motivational tip.

import { appState, updateWaterLog, getTodayKey } from "./state.js";
import { formatWater } from "./units.js";
import { generateWeeklyPlan, computeStreak } from "./planner.js";

const TIPS = [
  "Consistency beats intensity: showing up for three steady sessions a week builds lasting strength.",
  "Control the lowering phase of every rep for 2 seconds to protect joints and build more muscle.",
  "Hydration supports focus and recovery — keep water nearby between sets.",
  "Planned rest days are where your muscles actually repair and grow stronger.",
  "Write down your weights and reps. Small weekly improvements add up to major milestones."
];

function animateCountUp(el, target) {
  if (!el) return;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduced || target <= 0) {
    el.textContent = String(target);
    return;
  }
  const duration = 450;
  const start = performance.now();
  const tick = (now) => {
    const progress = Math.min(1, (now - start) / duration);
    el.textContent = String(Math.round(target * progress));
    if (progress < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

export function renderDashboard(container, { navigateTo, onStartWorkout }) {
  if (!container) return;
  const p = appState.profile;
  const units = p.units || "metric";
  const todayKey = getTodayKey();
  const todayWater = Number(appState.waterLogs[todayKey] || 0);
  const waterGoal = Number(p.waterGoalMl || 2600);
  const waterPct = Math.min(100, Math.round((todayWater / waterGoal) * 100));

  const plan = generateWeeklyPlan(appState.planSettings);
  const todayIdx = new Date().getDay();
  const todayPlan = plan[todayIdx];
  const streak = computeStreak(appState.workoutLogs, appState.planSettings);

  const loggedDates = new Set(appState.workoutLogs.map((l) => l.date));
  const tipIndex = new Date().getDate() % TIPS.length;

  const ringRadius = 42;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference - (waterPct / 100) * ringCircumference;

  container.innerHTML = `
    <div class="page-head">
      <div>
        <h2>Welcome back, ${p.displayName || "Athlete"}</h2>
        <p class="muted-text">Here is your training overview for today.</p>
      </div>
    </div>

    <div class="dashboard-grid">
      <!-- Today's Workout -->
      <article class="glass-card card">
        <div class="card-header">
          <h3>Today's Workout</h3>
          <span class="badge ${todayPlan.isRestDay ? "badge--success" : "badge--accent"}">${todayPlan.dayName}</span>
        </div>
        ${
          todayPlan.isRestDay
            ? `<p class="muted-text"><strong>${todayPlan.title}</strong> — Take a light walk, stretch, and let your body recover.</p>
               <button id="dash-open-planner" class="btn btn--secondary btn--sm" type="button">View Weekly Plan</button>`
            : `<p><strong>${todayPlan.title}</strong> · ${todayPlan.exercises.length} exercises</p>
               <ul class="compact-list">
                 ${todayPlan.exercises.slice(0, 4).map((e) => `<li>${e.name} <span class="muted-text">${e.sets}×${e.reps}</span></li>`).join("")}
               </ul>
               <div class="stack-actions">
                 <button id="dash-start-workout" class="btn btn--primary btn--sm" type="button">Start Workout</button>
                 <button id="dash-open-planner" class="btn btn--ghost btn--sm" type="button">Edit Plan</button>
               </div>`
        }
      </article>

      <!-- Water Progress Ring -->
      <article class="glass-card card">
        <div class="card-header">
          <h3>Water Intake</h3>
          <span class="muted-text">${waterPct}% of goal</span>
        </div>
        <div class="water-widget">
          <svg class="progress-ring" width="104" height="104" viewBox="0 0 104 104" aria-hidden="true">
            <circle class="progress-ring__bg" cx="52" cy="52" r="${ringRadius}" />
            <circle
              class="progress-ring__fill"
              cx="52"
              cy="52"
              r="${ringRadius}"
              stroke-dasharray="${ringCircumference}"
              stroke-dashoffset="${ringOffset}"
            />
            <text x="52" y="56" text-anchor="middle" class="progress-ring__text">${waterPct}%</text>
          </svg>
          <div class="water-controls">
            <div><strong>${formatWater(todayWater, units)}</strong> <span class="muted-text">/ ${formatWater(waterGoal, units)}</span></div>
            <div class="stack-actions">
              <button class="btn btn--secondary btn--sm water-btn" data-delta="250" type="button">+250 ml</button>
              <button class="btn btn--secondary btn--sm water-btn" data-delta="500" type="button">+500 ml</button>
              <button class="btn btn--ghost btn--sm water-btn" data-delta="-250" type="button">-250</button>
            </div>
          </div>
        </div>
      </article>

      <!-- Streak & Total Workouts -->
      <article class="glass-card card">
        <div class="card-header">
          <h3>Active Streak</h3>
          <span class="badge badge--accent">Rest days counted</span>
        </div>
        <div class="stat-row">
          <div>
            <div class="stat-value" id="dash-streak-num">${streak}</div>
            <div class="muted-text">day streak</div>
          </div>
          <div>
            <div class="stat-value" id="dash-workouts-num">${appState.workoutLogs.length}</div>
            <div class="muted-text">workouts logged</div>
          </div>
        </div>
        <button id="dash-open-achievements" class="btn btn--ghost btn--sm" type="button">View Badges</button>
      </article>

      <!-- Weekly Activity -->
      <article class="glass-card card">
        <div class="card-header">
          <h3>Weekly Activity</h3>
        </div>
        <div class="week-strip">
          ${Array.from({ length: 7 }, (_, i) => {
            const d = new Date();
            d.setDate(d.getDate() - (6 - i));
            const key = getTodayKey(d);
            const dayPlan = plan[d.getDay()];
            const done = loggedDates.has(key);
            const rest = dayPlan?.isRestDay;
            const cls = done ? "done" : rest ? "rest" : "";
            return `
              <div class="week-day ${cls}">
                <span class="week-day__name">${dayPlan.dayName}</span>
                <span class="week-day__dot">${done ? "✓" : rest ? "R" : "·"}</span>
              </div>
            `;
          }).join("")}
        </div>
      </article>
    </div>

    <!-- Motivational Tip -->
    <article class="glass-card card card--subtle">
      <div class="card-header"><h3>Daily Training Tip</h3></div>
      <p class="muted-text">${TIPS[tipIndex]}</p>
    </article>
  `;

  animateCountUp(document.getElementById("dash-streak-num"), streak);
  animateCountUp(document.getElementById("dash-workouts-num"), appState.workoutLogs.length);

  container.querySelectorAll(".water-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      await updateWaterLog(Number(btn.dataset.delta));
      renderDashboard(container, { navigateTo, onStartWorkout });
    });
  });

  document.getElementById("dash-start-workout")?.addEventListener("click", () => {
    onStartWorkout?.(todayPlan);
  });
  document.getElementById("dash-open-planner")?.addEventListener("click", () => {
    navigateTo?.("planner");
  });
  document.getElementById("dash-open-achievements")?.addEventListener("click", () => {
    navigateTo?.("achievements");
  });
}
