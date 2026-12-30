// Timer page: Rest timer + Interval (HIIT) timer with Web Audio API chime.

let timerInterval = null;
let mode = "rest"; // "rest" | "interval"
let soundEnabled = true;

let restTotalSec = 90;
let restRemainingSec = 90;
let isRunning = false;

let intervalWorkSec = 40;
let intervalRestSec = 20;
let intervalRounds = 6;
let currentRound = 1;
let currentPhase = "work"; // "work" | "rest"
let intervalRemainingSec = 40;

function playChime(freq = 660, duration = 0.22) {
  if (!soundEnabled) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(0.18, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  } catch {
    // Audio playback may be blocked until user interaction
  }
}

function formatClock(totalSec) {
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function renderTimer(container) {
  if (!container) return;

  const activeTotal =
    mode === "rest"
      ? restTotalSec
      : currentPhase === "work"
        ? intervalWorkSec
        : intervalRestSec;
  const activeRem = mode === "rest" ? restRemainingSec : intervalRemainingSec;
  const pct = activeTotal > 0 ? Math.max(0, Math.min(1, activeRem / activeTotal)) : 0;
  const r = 74;
  const circ = 2 * Math.PI * r;
  const offset = circ * (1 - pct);

  container.innerHTML = `
    <div class="page-head">
      <div>
        <h2>Training Timer</h2>
        <p class="muted-text">Stay on pace between sets or run guided intervals — works offline.</p>
      </div>
      <button id="timer-sound-btn" class="btn btn--secondary btn--sm" type="button">
        ${soundEnabled ? "Sound: On" : "Sound: Muted"}
      </button>
    </div>

    <article class="glass-card card timer-card">
      <div class="segmented-tabs" role="tablist">
        <button class="tab-btn ${mode === "rest" ? "active" : ""}" data-timer-mode="rest" type="button">Rest Timer</button>
        <button class="tab-btn ${mode === "interval" ? "active" : ""}" data-timer-mode="interval" type="button">Interval Timer</button>
      </div>

      <div class="timer-display">
        <svg class="progress-ring progress-ring--lg" width="180" height="180" viewBox="0 0 180 180" aria-hidden="true">
          <circle class="progress-ring__bg" cx="90" cy="90" r="${r}" />
          <circle
            class="progress-ring__fill"
            cx="90"
            cy="90"
            r="${r}"
            stroke-dasharray="${circ}"
            stroke-dashoffset="${offset}"
          />
        </svg>
        <div class="timer-clock">
          <span class="timer-phase">
            ${mode === "rest" ? "Rest" : `${currentPhase.toUpperCase()} · Round ${currentRound}/${intervalRounds}`}
          </span>
          <strong class="timer-digits">${formatClock(activeRem)}</strong>
        </div>
      </div>

      <div class="stack-actions" style="justify-content:center;">
        <button id="timer-toggle-btn" class="btn btn--primary" type="button">
          ${isRunning ? "Pause" : "Start"}
        </button>
        <button id="timer-reset-btn" class="btn btn--secondary" type="button">Reset</button>
      </div>

      ${
        mode === "rest"
          ? `<div class="chip-row" style="justify-content:center;">
              ${[30, 60, 90, 120, 180]
                .map(
                  (sec) =>
                    `<button type="button" class="chip ${restTotalSec === sec ? "active" : ""} rest-preset-btn" data-sec="${sec}">${sec}s</button>`
                )
                .join("")}
            </div>`
          : `<div class="field-grid field-grid--3">
              <div class="field">
                <label for="int-work">Work (sec)</label>
                <input id="int-work" type="number" min="5" max="300" value="${intervalWorkSec}" />
              </div>
              <div class="field">
                <label for="int-rest">Rest (sec)</label>
                <input id="int-rest" type="number" min="5" max="300" value="${intervalRestSec}" />
              </div>
              <div class="field">
                <label for="int-rounds">Rounds</label>
                <input id="int-rounds" type="number" min="1" max="30" value="${intervalRounds}" />
              </div>
            </div>`
      }
    </article>
  `;

  document.getElementById("timer-sound-btn")?.addEventListener("click", () => {
    soundEnabled = !soundEnabled;
    if (soundEnabled) playChime(740, 0.15);
    renderTimer(container);
  });

  container.querySelectorAll("[data-timer-mode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      clearInterval(timerInterval);
      isRunning = false;
      mode = btn.dataset.timerMode;
      renderTimer(container);
    });
  });

  container.querySelectorAll(".rest-preset-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      clearInterval(timerInterval);
      isRunning = false;
      restTotalSec = Number(btn.dataset.sec);
      restRemainingSec = restTotalSec;
      renderTimer(container);
    });
  });

  ["int-work", "int-rest", "int-rounds"].forEach((id) => {
    document.getElementById(id)?.addEventListener("change", () => {
      intervalWorkSec = Math.max(5, Number(document.getElementById("int-work").value) || 40);
      intervalRestSec = Math.max(5, Number(document.getElementById("int-rest").value) || 20);
      intervalRounds = Math.max(1, Number(document.getElementById("int-rounds").value) || 6);
      currentRound = 1;
      currentPhase = "work";
      intervalRemainingSec = intervalWorkSec;
      renderTimer(container);
    });
  });

  document.getElementById("timer-reset-btn")?.addEventListener("click", () => {
    clearInterval(timerInterval);
    isRunning = false;
    if (mode === "rest") {
      restRemainingSec = restTotalSec;
    } else {
      currentRound = 1;
      currentPhase = "work";
      intervalRemainingSec = intervalWorkSec;
    }
    renderTimer(container);
  });

  document.getElementById("timer-toggle-btn")?.addEventListener("click", () => {
    if (isRunning) {
      clearInterval(timerInterval);
      isRunning = false;
      renderTimer(container);
      return;
    }

    isRunning = true;
    playChime(520, 0.12);
    timerInterval = setInterval(() => {
      if (mode === "rest") {
        restRemainingSec -= 1;
        if (restRemainingSec <= 0) {
          restRemainingSec = 0;
          clearInterval(timerInterval);
          isRunning = false;
          playChime(880, 0.35);
        }
      } else {
        intervalRemainingSec -= 1;
        if (intervalRemainingSec <= 0) {
          if (currentPhase === "work") {
            currentPhase = "rest";
            intervalRemainingSec = intervalRestSec;
            playChime(660, 0.25);
          } else if (currentRound < intervalRounds) {
            currentRound += 1;
            currentPhase = "work";
            intervalRemainingSec = intervalWorkSec;
            playChime(880, 0.25);
          } else {
            intervalRemainingSec = 0;
            clearInterval(timerInterval);
            isRunning = false;
            playChime(980, 0.45);
          }
        }
      }
      const activeContainer = document.getElementById("page-timer");
      if (activeContainer && activeContainer.classList.contains("active")) {
        renderTimer(activeContainer);
      }
    }, 1000);

    renderTimer(container);
  });
}
