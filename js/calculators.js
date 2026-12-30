// Fitness calculators (pure functions + UI rendering).
// All results are estimates for informational purposes only, not medical advice.

import { appState, isUnder18 } from "./state.js";
import {
  lbToKg,
  kgToLb,
  ftInToCm,
  cmToFtIn,
  formatWater,
  displayWeightValue
} from "./units.js";

const ACTIVITY_MULTIPLIERS = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  very_active: 1.9
};

/**
 * BMI = weightKg / (heightM ^ 2)
 */
export function calculateBMI(weightKg, heightCm) {
  if (!(weightKg > 0) || !(heightCm > 0)) return null;
  const hM = heightCm / 100;
  const bmi = weightKg / (hM * hM);
  let category = "Normal weight";
  if (bmi < 18.5) category = "Underweight";
  else if (bmi < 25) category = "Normal weight";
  else if (bmi < 30) category = "Overweight";
  else category = "Obesity";
  return { bmi: Number(bmi.toFixed(1)), category };
}

/**
 * Mifflin-St Jeor BMR
 * Male:   10*w + 6.25*h - 5*a + 5
 * Female: 10*w + 6.25*h - 5*a - 161
 */
export function calculateBMR({ weightKg, heightCm, age, sex }) {
  if (!(weightKg > 0) || !(heightCm > 0) || !(age > 0)) return null;
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age;
  const bmr = sex === "female" ? base - 161 : base + 5;
  return Math.round(bmr);
}

/**
 * Daily Calories (TDEE + goal adjustment)
 */
export function calculateDailyCalories({ bmr, activityLevel, goal }) {
  if (!(bmr > 0)) return null;
  const mult = ACTIVITY_MULTIPLIERS[activityLevel] || 1.55;
  const tdee = Math.round(bmr * mult);
  let target = tdee;
  if (goal === "lose_fat") target = Math.max(1200, tdee - 400);
  else if (goal === "build_muscle") target = tdee + 250;
  return { tdee, target };
}

/**
 * Protein & Macros breakdown
 */
export function calculateMacros({ calories, weightKg, goal }) {
  if (!(calories > 0) || !(weightKg > 0)) return null;
  const proteinPerKg = goal === "build_muscle" ? 2.0 : goal === "lose_fat" ? 2.0 : 1.6;
  const proteinG = Math.round(weightKg * proteinPerKg);
  const fatG = Math.round((calories * 0.27) / 9);
  const remainingCal = Math.max(0, calories - proteinG * 4 - fatG * 9);
  const carbsG = Math.round(remainingCal / 4);
  return { proteinG, carbsG, fatG };
}

/**
 * Epley One-Rep Max: w * (1 + r / 30)
 */
export function calculateEpley1RM(weight, reps) {
  if (!(weight > 0) || !(reps >= 1)) return null;
  const oneRM = reps === 1 ? weight : weight * (1 + reps / 30);
  return {
    oneRM: Number(oneRM.toFixed(1)),
    percentages: [90, 85, 80, 75, 70].map((pct) => ({
      pct,
      weight: Number(((oneRM * pct) / 100).toFixed(1))
    }))
  };
}

/**
 * Daily Water Intake estimate (ml)
 */
export function calculateWaterIntake(weightKg, extraActivityMin = 0) {
  if (!(weightKg > 0)) return null;
  const baseMl = weightKg * 35;
  const activityMl = Math.max(0, extraActivityMin) * 12;
  return Math.round(baseMl + activityMl);
}

/**
 * Barbell Plate Loader (calculates plates needed per side)
 */
export function calculateBarbellPlates(targetWeight, barWeight = 20, units = "metric") {
  if (!(targetWeight > 0) || !(barWeight > 0) || targetWeight < barWeight) return null;
  const available =
    units === "imperial"
      ? [45, 35, 25, 10, 5, 2.5]
      : [25, 20, 15, 10, 5, 2.5, 1.25];

  let perSide = (targetWeight - barWeight) / 2;
  const plates = [];

  for (const plate of available) {
    const count = Math.floor((perSide + 1e-6) / plate);
    if (count > 0) {
      plates.push({ plate, count });
      perSide -= count * plate;
    }
  }

  const loadedTotal =
    barWeight + 2 * plates.reduce((sum, p) => sum + p.plate * p.count, 0);

  return {
    plates,
    loadedTotal: Number(loadedTotal.toFixed(2)),
    remainderPerSide: Number(Math.max(0, perSide).toFixed(2))
  };
}

/**
 * Renders the Calculators page and binds live form handlers.
 */
export function renderCalculators(container) {
  if (!container) return;
  const p = appState.profile;
  const units = p.units || "metric";
  const under18 = isUnder18(p);
  const wVal = displayWeightValue(p.weightKg, units, 1);
  const { feet, inches } = cmToFtIn(p.heightCm || 175);
  const unitW = units === "imperial" ? "lb" : "kg";

  container.innerHTML = `
    <div class="page-head">
      <div>
        <h2>Fitness Calculators</h2>
        <p class="muted-text">Pre-filled from your profile. Estimates only — not medical advice.</p>
      </div>
    </div>

    ${
      under18
        ? `<div class="alert alert--warning">
            <div>
              <strong>Youth Safety Mode Active (Under 18):</strong>
              Calorie, macro, and weight-loss calculators are hidden. Focus on balanced meals, hydration, and learning great form — talk with a doctor, parent, or coach for personalized nutrition guidance.
            </div>
          </div>`
        : ""
    }

    <div class="grid-two">
      <!-- BMI -->
      <article class="glass-card card">
        <div class="card-header"><h3>BMI Calculator</h3></div>
        <form id="calc-bmi-form" class="calc-form" novalidate>
          <div class="field-grid">
            <div class="field">
              <label for="bmi-weight">Weight (${unitW})</label>
              <input id="bmi-weight" type="number" step="0.1" min="20" max="500" value="${wVal}" required />
            </div>
            ${
              units === "imperial"
                ? `<div class="field">
                    <label for="bmi-ft">Height (ft / in)</label>
                    <div class="inline-pair">
                      <input id="bmi-ft" type="number" min="3" max="8" value="${feet}" aria-label="Feet" required />
                      <input id="bmi-in" type="number" min="0" max="11" value="${inches}" aria-label="Inches" required />
                    </div>
                  </div>`
                : `<div class="field">
                    <label for="bmi-cm">Height (cm)</label>
                    <input id="bmi-cm" type="number" min="90" max="250" value="${Math.round(p.heightCm)}" required />
                  </div>`
            }
          </div>
          <button type="submit" class="btn btn--primary btn--sm">Calculate BMI</button>
          <div id="bmi-result" class="calc-result"></div>
        </form>
      </article>

      <!-- BMR -->
      <article class="glass-card card">
        <div class="card-header"><h3>BMR (Mifflin-St Jeor)</h3></div>
        <form id="calc-bmr-form" class="calc-form" novalidate>
          <div class="field-grid">
            <div class="field">
              <label for="bmr-age">Age</label>
              <input id="bmr-age" type="number" min="10" max="110" value="${p.age}" required />
            </div>
            <div class="field">
              <label for="bmr-sex">Sex</label>
              <select id="bmr-sex">
                <option value="male" ${p.sex === "male" ? "selected" : ""}>Male</option>
                <option value="female" ${p.sex === "female" ? "selected" : ""}>Female</option>
              </select>
            </div>
          </div>
          <button type="submit" class="btn btn--primary btn--sm">Calculate BMR</button>
          <div id="bmr-result" class="calc-result"></div>
        </form>
      </article>

      ${
        !under18
          ? `
      <!-- Daily Calories & Macros -->
      <article class="glass-card card">
        <div class="card-header"><h3>Daily Calories &amp; Macros</h3></div>
        <form id="calc-tdee-form" class="calc-form" novalidate>
          <div class="field-grid">
            <div class="field">
              <label for="tdee-activity">Activity Level</label>
              <select id="tdee-activity">
                <option value="sedentary" ${p.activityLevel === "sedentary" ? "selected" : ""}>Sedentary</option>
                <option value="light" ${p.activityLevel === "light" ? "selected" : ""}>Light (1–3 days/wk)</option>
                <option value="moderate" ${p.activityLevel === "moderate" ? "selected" : ""}>Moderate (3–5 days/wk)</option>
                <option value="active" ${p.activityLevel === "active" ? "selected" : ""}>Active (6–7 days/wk)</option>
                <option value="very_active" ${p.activityLevel === "very_active" ? "selected" : ""}>Very Active</option>
              </select>
            </div>
            <div class="field">
              <label for="tdee-goal">Goal</label>
              <select id="tdee-goal">
                <option value="general_fitness" ${p.goal === "general_fitness" ? "selected" : ""}>Maintain / Fitness</option>
                <option value="build_muscle" ${p.goal === "build_muscle" ? "selected" : ""}>Build Muscle (+250)</option>
                <option value="lose_fat" ${p.goal === "lose_fat" ? "selected" : ""}>Lose Fat (-400)</option>
              </select>
            </div>
          </div>
          <button type="submit" class="btn btn--primary btn--sm">Calculate Calories &amp; Macros</button>
          <div id="tdee-result" class="calc-result"></div>
        </form>
      </article>`
          : ""
      }

      <!-- One-Rep Max (Epley) -->
      <article class="glass-card card">
        <div class="card-header"><h3>One-Rep Max (Epley)</h3></div>
        <form id="calc-1rm-form" class="calc-form" novalidate>
          <div class="field-grid">
            <div class="field">
              <label for="orm-weight">Lift Weight (${unitW})</label>
              <input id="orm-weight" type="number" step="0.5" min="1" max="1000" value="${units === "imperial" ? 135 : 60}" required />
            </div>
            <div class="field">
              <label for="orm-reps">Reps (1–15)</label>
              <input id="orm-reps" type="number" min="1" max="15" value="5" required />
            </div>
          </div>
          <button type="submit" class="btn btn--primary btn--sm">Estimate 1RM</button>
          <div id="orm-result" class="calc-result"></div>
        </form>
      </article>

      <!-- Water Intake -->
      <article class="glass-card card">
        <div class="card-header"><h3>Daily Water Intake</h3></div>
        <form id="calc-water-form" class="calc-form" novalidate>
          <div class="field-grid">
            <div class="field">
              <label for="water-weight">Weight (${unitW})</label>
              <input id="water-weight" type="number" step="0.1" min="20" max="500" value="${wVal}" required />
            </div>
            <div class="field">
              <label for="water-mins">Workout Minutes</label>
              <input id="water-mins" type="number" min="0" max="300" value="45" required />
            </div>
          </div>
          <button type="submit" class="btn btn--primary btn--sm">Calculate Water</button>
          <div id="water-result" class="calc-result"></div>
        </form>
      </article>

      <!-- Barbell Plates -->
      <article class="glass-card card">
        <div class="card-header"><h3>Barbell Plate Loader</h3></div>
        <form id="calc-plates-form" class="calc-form" novalidate>
          <div class="field-grid">
            <div class="field">
              <label for="plate-target">Target Weight (${unitW})</label>
              <input id="plate-target" type="number" step="0.5" min="15" max="1000" value="${units === "imperial" ? 185 : 80}" required />
            </div>
            <div class="field">
              <label for="plate-bar">Bar Weight (${unitW})</label>
              <select id="plate-bar">
                ${
                  units === "imperial"
                    ? `<option value="45">45 lb (Standard)</option><option value="35">35 lb (Women's)</option>`
                    : `<option value="20">20 kg (Standard)</option><option value="15">15 kg (Women's)</option>`
                }
              </select>
            </div>
          </div>
          <button type="submit" class="btn btn--primary btn--sm">Load Barbell</button>
          <div id="plates-result" class="calc-result"></div>
        </form>
      </article>
    </div>
  `;

  const getWeightKgFromInput = (id) => {
    const val = Number(document.getElementById(id)?.value);
    if (!(val > 0)) return NaN;
    return units === "imperial" ? lbToKg(val) : val;
  };

  const getHeightCmFromInputs = () => {
    if (units === "imperial") {
      const ft = Number(document.getElementById("bmi-ft")?.value);
      const inc = Number(document.getElementById("bmi-in")?.value);
      if (!(ft >= 2) || inc < 0 || inc > 11) return NaN;
      return ftInToCm(ft, inc);
    }
    return Number(document.getElementById("bmi-cm")?.value);
  };

  const runBMI = () => {
    const out = document.getElementById("bmi-result");
    const w = getWeightKgFromInput("bmi-weight");
    const h = getHeightCmFromInputs();
    const res = calculateBMI(w, h);
    if (!res) {
      out.innerHTML = `<span class="text-danger">Please enter valid height and weight.</span>`;
      return;
    }
    out.innerHTML = `<strong>${res.bmi}</strong> <span class="badge badge--accent">${res.category}</span>`;
  };

  const runBMR = () => {
    const out = document.getElementById("bmr-result");
    const w = getWeightKgFromInput("bmi-weight") || p.weightKg;
    const h = getHeightCmFromInputs() || p.heightCm;
    const age = Number(document.getElementById("bmr-age").value);
    const sex = document.getElementById("bmr-sex").value;
    const bmr = calculateBMR({ weightKg: w, heightCm: h, age, sex });
    if (!bmr || age < 10 || age > 110) {
      out.innerHTML = `<span class="text-danger">Enter a valid age (10–110) and measurements.</span>`;
      return;
    }
    out.innerHTML = `<strong>${bmr} kcal/day</strong> <span class="muted-text">resting energy</span>`;
    return bmr;
  };

  const runTDEE = () => {
    const out = document.getElementById("tdee-result");
    if (!out) return;
    const bmr = runBMR();
    if (!bmr) return;
    const activityLevel = document.getElementById("tdee-activity").value;
    const goal = document.getElementById("tdee-goal").value;
    const cal = calculateDailyCalories({ bmr, activityLevel, goal });
    const w = getWeightKgFromInput("bmi-weight") || p.weightKg;
    const macros = calculateMacros({ calories: cal.target, weightKg: w, goal });
    out.innerHTML = `
      <div><strong>${cal.target} kcal/day</strong> <span class="muted-text">(Maintenance: ${cal.tdee} kcal)</span></div>
      <div class="macro-pills">
        <span class="badge badge--accent">Protein ${macros.proteinG}g</span>
        <span class="badge">Carbs ${macros.carbsG}g</span>
        <span class="badge">Fat ${macros.fatG}g</span>
      </div>
    `;
  };

  const run1RM = () => {
    const out = document.getElementById("orm-result");
    const w = Number(document.getElementById("orm-weight").value);
    const r = Number(document.getElementById("orm-reps").value);
    if (!(w > 0) || !(r >= 1 && r <= 20)) {
      out.innerHTML = `<span class="text-danger">Enter a positive weight and 1–20 reps.</span>`;
      return;
    }
    const res = calculateEpley1RM(w, r);
    out.innerHTML = `
      <div>Estimated 1RM: <strong>${res.oneRM} ${unitW}</strong></div>
      <div class="macro-pills">
        ${res.percentages.map((x) => `<span class="badge">${x.pct}%: ${x.weight} ${unitW}</span>`).join("")}
      </div>
    `;
  };

  const runWater = () => {
    const out = document.getElementById("water-result");
    const w = getWeightKgFromInput("water-weight");
    const mins = Number(document.getElementById("water-mins").value);
    if (!(w > 0) || mins < 0 || mins > 360) {
      out.innerHTML = `<span class="text-danger">Enter valid weight and workout minutes (0–360).</span>`;
      return;
    }
    const ml = calculateWaterIntake(w, mins);
    out.innerHTML = `Recommended: <strong>${formatWater(ml, units)}</strong> <span class="muted-text">(${Math.round(ml)} ml)</span>`;
  };

  const runPlates = () => {
    const out = document.getElementById("plates-result");
    const target = Number(document.getElementById("plate-target").value);
    const bar = Number(document.getElementById("plate-bar").value);
    if (!(target >= bar)) {
      out.innerHTML = `<span class="text-danger">Target weight must be at least the bar weight (${bar} ${unitW}).</span>`;
      return;
    }
    const res = calculateBarbellPlates(target, bar, units);
    if (!res.plates.length) {
      out.innerHTML = `Empty bar only (<strong>${bar} ${unitW}</strong>).`;
      return;
    }
    out.innerHTML = `
      <div>Per side: ${res.plates.map((p) => `<span class="badge badge--accent">${p.count} × ${p.plate} ${unitW}</span>`).join(" ")}</div>
      ${res.remainderPerSide > 0 ? `<div class="muted-text">Total loaded: ${res.loadedTotal} ${unitW} (${res.remainderPerSide} ${unitW}/side unallocated)</div>` : ""}
    `;
  };

  document.getElementById("calc-bmi-form")?.addEventListener("submit", (e) => { e.preventDefault(); runBMI(); });
  document.getElementById("calc-bmr-form")?.addEventListener("submit", (e) => { e.preventDefault(); runBMR(); });
  document.getElementById("calc-tdee-form")?.addEventListener("submit", (e) => { e.preventDefault(); runTDEE(); });
  document.getElementById("calc-1rm-form")?.addEventListener("submit", (e) => { e.preventDefault(); run1RM(); });
  document.getElementById("calc-water-form")?.addEventListener("submit", (e) => { e.preventDefault(); runWater(); });
  document.getElementById("calc-plates-form")?.addEventListener("submit", (e) => { e.preventDefault(); runPlates(); });

  // Run initial calculations so screen is immediately informative
  runBMI();
  runBMR();
  if (!under18) runTDEE();
  run1RM();
  runWater();
  runPlates();
}
