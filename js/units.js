// Unit conversion and formatting helpers (metric: kg/cm/ml <-> imperial: lb/ft-in/oz).
// Canonical internal storage uses kg, cm, and ml so switching units never loses precision.

const KG_TO_LB = 2.20462262185;
const CM_TO_IN = 0.3937007874;
const ML_TO_OZ = 0.0338140227;

/**
 * Converts kilograms to pounds.
 */
export function kgToLb(kg) {
  return kg * KG_TO_LB;
}

/**
 * Converts pounds to kilograms.
 */
export function lbToKg(lb) {
  return lb / KG_TO_LB;
}

/**
 * Converts centimeters to { feet, inches }.
 */
export function cmToFtIn(cm) {
  const totalInches = Math.round(cm * CM_TO_IN);
  const feet = Math.floor(totalInches / 12);
  const inches = totalInches % 12;
  return { feet, inches };
}

/**
 * Converts feet and inches to centimeters.
 */
export function ftInToCm(feet, inches = 0) {
  const totalInches = Number(feet) * 12 + Number(inches);
  return totalInches / CM_TO_IN;
}

/**
 * Converts milliliters to US fluid ounces.
 */
export function mlToOz(ml) {
  return ml * ML_TO_OZ;
}

/**
 * Formats weight according to the active unit system.
 */
export function formatWeight(kg, units = "metric", decimals = 1) {
  if (!Number.isFinite(kg)) return "—";
  if (units === "imperial") {
    return `${kgToLb(kg).toFixed(decimals)} lb`;
  }
  return `${Number(kg).toFixed(decimals)} kg`;
}

/**
 * Returns weight numeric value in the active unit system.
 */
export function displayWeightValue(kg, units = "metric", decimals = 1) {
  if (!Number.isFinite(kg)) return "";
  const val = units === "imperial" ? kgToLb(kg) : Number(kg);
  return Number(val.toFixed(decimals));
}

/**
 * Parses a weight entered in the active unit system into canonical kg.
 */
export function parseWeightToKg(value, units = "metric") {
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0) return NaN;
  return units === "imperial" ? lbToKg(num) : num;
}

/**
 * Formats height according to the active unit system.
 */
export function formatHeight(cm, units = "metric") {
  if (!Number.isFinite(cm)) return "—";
  if (units === "imperial") {
    const { feet, inches } = cmToFtIn(cm);
    return `${feet}' ${inches}"`;
  }
  return `${Math.round(cm)} cm`;
}

/**
 * Formats water volume according to the active unit system.
 */
export function formatWater(ml, units = "metric") {
  if (!Number.isFinite(ml)) return "—";
  if (units === "imperial") {
    return `${Math.round(mlToOz(ml))} oz`;
  }
  if (ml >= 1000) {
    return `${(ml / 1000).toFixed(2).replace(/\.?0+$/, "")} L`;
  }
  return `${Math.round(ml)} ml`;
}
