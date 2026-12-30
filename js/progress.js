// Progress page: SVG charts for body weight, strength (estimated 1RM), and workout volume.

import { appState, addWeightLog, getTodayKey } from "./state.js";
import { EXERCISES } from "./exercise-data.js";
import { displayWeightValue, parseWeightToKg } from "./units.js";

function renderLineChartSVG(points, unitLabel) {
  if (!points.length) {
    return `<p class="muted-text">Not enough data yet. Log at least one entry to see your chart.</p>`;
  }

  const width = 460;
  const height = 180;
  const padX = 36;
  const padY = 24;
  const values = points.map((p) => p.value);
  const minV = Math.min(...values);
  const maxV = Math.max(...values);
  const span = maxV - minV || 1;

  const coords = points.map((p, i) => {
    const x = points.length === 1 ? width / 2 : padX + (i / (points.length - 1)) * (width - padX * 2);
    const y = height - padY - ((p.value - minV) / span) * (height - padY * 2);
    return { ...p, x, y };
  });

  const polyline = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(" ");

  return `
    <svg class="chart-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="Progress chart">
      <line x1="${padX}" y1="${height - padY}" x2="${width - padX}" y2="${height - padY}" class="chart-axis" />
      ${
        coords.length > 1
          ? `<polyline fill="none" class="chart-line" points="${polyline}" />`
          : ""
      }
      ${coords
        .map(
          (c) => `
          <g>
            <circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="4.5" class="chart-dot" />
            <text x="${c.x.toFixed(1)}" y="${(c.y - 10).toFixed(1)}" text-anchor="middle" class="chart-label">
              ${c.value} ${unitLabel}
            </text>
          </g>
        `
        )
        .join("")}
    </svg>
    <div class="chart-dates">
      <span>${points[0].label}</span>
      <span>${points[points.length - 1].label}</span>
    </div>
  `;
}

export function renderProgress(container, { showToast }) {
  if (!container) return;
  const units = appState.profile.units || "metric";
  const unitW = units === "imperial" ? "lb" : "kg";
  const currentW = displayWeightValue(appState.profile.weightKg, units, 1);

  const weightPoints = (appState.weightLogs || []).slice(-12).map((w) => ({
    label: w.date.slice(5),
    value: displayWeightValue(w.weightKg, units, 1)
  }));

  const volumePoints = [...(appState.workoutLogs || [])]
    .slice(0, 10)
    .reverse()
    .map((l) => ({
      label: (l.date || "").slice(5),
      value: displayWeightValue(l.totalVolumeKg || 0, units, 0)
    }));

  const loggedExerciseIds = Array.from(
    new Set(appState.workoutLogs.flatMap((l) => (l.exercises || []).map((e) => e.exerciseId)))
  );
  const selectedExId = loggedExerciseIds[0] || EXERCISES[0].id;

  const buildStrengthPoints = (exId) =>
    [...(appState.workoutLogs || [])]
      .reverse()
      .map((l) => {
        const match = (l.exercises || []).find((e) => e.exerciseId === exId);
        if (!match) return null;
        let best1RM = 0;
        for (const s of match.sets || []) {
          const w = Number(s.weightKg) || 0;
          const r = Number(s.reps) || 0;
          if (w > 0 && r > 0) {
            const est = r === 1 ? w : w * (1 + r / 30);
            if (est > best1RM) best1RM = est;
          }
        }
        return best1RM > 0
          ? { label: (l.date || "").slice(5), value: displayWeightValue(best1RM, units, 1) }
          : null;
      })
      .filter(Boolean)
      .slice(-10);

  container.innerHTML = `
    <div class="page-head">
      <div>
        <h2>Progress &amp; Analytics</h2>
        <p class="muted-text">Track body weight, estimated strength, and total workout volume.</p>
      </div>
    </div>

    <div class="grid-two">
      <!-- Body Weight -->
      <article class="glass-card card">
        <div class="card-header">
          <h3>Body Weight</h3>
          <form id="quick-weight-form" class="inline-pair" novalidate>
            <input id="quick-weight-input" type="number" step="0.1" min="20" max="500" value="${currentW}" aria-label="Body weight in ${unitW}" style="width:110px;" />
            <button type="submit" class="btn btn--secondary btn--sm">Log</button>
          </form>
        </div>
        ${renderLineChartSVG(weightPoints, unitW)}
      </article>

      <!-- Strength Progress -->
      <article class="glass-card card">
        <div class="card-header">
          <h3>Strength (Est. 1RM)</h3>
          <select id="progress-ex-select" aria-label="Select exercise" style="max-width:200px;">
            ${EXERCISES.map(
              (e) => `<option value="${e.id}" ${e.id === selectedExId ? "selected" : ""}>${e.name}</option>`
            ).join("")}
          </select>
        </div>
        <div id="strength-chart-wrap">
          ${renderLineChartSVG(buildStrengthPoints(selectedExId), unitW)}
        </div>
      </article>
    </div>

    <!-- Workout Volume -->
    <article class="glass-card card">
      <div class="card-header">
        <h3>Workout Volume (${unitW} lifted per session)</h3>
      </div>
      ${renderLineChartSVG(volumePoints, unitW)}
    </article>
  `;

  document.getElementById("quick-weight-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const raw = document.getElementById("quick-weight-input").value;
    const kg = parseWeightToKg(raw, units);
    if (!Number.isFinite(kg) || kg < 20 || kg > 400) {
      showToast?.("Enter a valid body weight.");
      return;
    }
    await addWeightLog(kg, getTodayKey());
    showToast?.("Weight logged.");
    renderProgress(container, { showToast });
  });

  document.getElementById("progress-ex-select")?.addEventListener("change", (e) => {
    const wrap = document.getElementById("strength-chart-wrap");
    if (wrap) {
      wrap.innerHTML = renderLineChartSVG(buildStrengthPoints(e.target.value), unitW);
    }
  });
}
