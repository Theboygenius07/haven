// How nicotine dependence develops, as a small model the whole game runs on.
//
// The shape follows how the NHS describes it, compressed into game days:
//  - each dose gives a short good feeling (the "buzz");
//  - with repeated doses the body adapts (tolerance): each dose does less,
//    doses are needed more often, and "feeling normal" without one drops;
//  - between doses, cravings build, and they build faster the higher the tolerance;
//  - when doses stop, cravings are strongest at first, then fade as tolerance falls.
//
// Everything here is a pure function so it can be unit tested and explained.

import { TUNE } from './config';

/** Hours between doses. Starts at 6 and shrinks as tolerance grows ("needing more"). */
export function doseInterval(tolerance: number): number {
  return 6 / (1 + 2 * tolerance);
}

/** How strong the good feeling from one dose is, 0 to 1. Fades with tolerance. */
export function buzzStrength(tolerance: number): number {
  return Math.max(0.15, 1 - 0.75 * tolerance);
}

/** Mood a hooked citizen settles at between doses: "feeling normal" sinks with tolerance. */
export function normalMood(tolerance: number): number {
  return 70 - 40 * tolerance;
}

/** The ceiling cravings can reach. Support (healer, games field) lowers it. */
export function cravingCap(tolerance: number, support: number): number {
  return 80 * tolerance * (1 - support);
}

/** How fast cravings build per hour without a dose. */
export function cravingRate(tolerance: number): number {
  return 4 + 30 * tolerance;
}

/** Price per citizen per restock: free at first, then rising with tolerance. */
export function pricePerCitizen(daysHooked: number, tolerance: number): number {
  if (daysHooked < TUNE.freeDays) return 0;
  return 1 + Math.round(4 * tolerance);
}

/** Combined support from recovery buildings, 0 to 0.7. */
export function supportLevel(hasHealer: boolean, hasField: boolean): number {
  return (hasHealer ? 0.4 : 0) + (hasField ? 0.25 : 0) + (hasHealer && hasField ? 0.05 : 0);
}

/** Mood of a hooked citizen right now. */
export function hookedMood(tolerance: number, buzz: number, craving: number): number {
  return clamp(normalMood(tolerance) + 30 * buzz - 0.45 * craving, 5, 100);
}

/** How much work a citizen gets done, from their mood. 70 mood = 100%. */
export function productivity(mood: number): number {
  return clamp(mood / 70, 0.35, 1.25);
}

export interface DepState {
  /** Tolerance, 0 to 1. */
  tol: number;
  /** Craving, 0 to 100. */
  craving: number;
  /** The good feeling right after a dose, 0 to 1, fading over a few hours. */
  buzz: number;
  /** Doses left in the current supply. */
  supply: number;
  /** Hours until the next dose is wanted. */
  untilDose: number;
}

export interface StepResult {
  dosed: boolean;
  ranOut: boolean;
}

/**
 * Advance a hooked group by `hours`. `supplyOn` is false once the ruler has
 * closed the supply for good. Mutates and returns what happened.
 */
export function stepDependence(d: DepState, hours: number, supplyOn: boolean, support: number): StepResult {
  const res: StepResult = { dosed: false, ranOut: false };
  d.buzz = Math.max(0, d.buzz - hours * 0.25);
  d.untilDose -= hours;

  if (d.untilDose <= 0) {
    if (supplyOn && d.supply > 0) {
      d.supply -= 1;
      d.buzz = buzzStrength(d.tol);
      d.craving = 0;
      d.tol = Math.min(TUNE.maxTolerance, d.tol + TUNE.toleranceGainPerDose);
      d.untilDose = doseInterval(d.tol);
      res.dosed = true;
    } else {
      // Wanted a dose and none was there.
      if (supplyOn) res.ranOut = true;
      d.untilDose = 0;
    }
  }

  if (!res.dosed && d.untilDose <= 0) {
    d.craving = Math.min(cravingCap(d.tol, support), d.craving + cravingRate(d.tol) * hours);
  }

  if (!supplyOn) {
    // Recovery: the body slowly readjusts, which lowers the craving ceiling.
    d.tol = Math.max(0, d.tol - TUNE.toleranceLossPerHour * hours);
    d.craving = Math.min(d.craving, cravingCap(d.tol, support));
  }
  return res;
}

/** A peddler got through during recovery: one dose, which resets the clock. */
export function relapse(d: DepState): void {
  d.buzz = buzzStrength(d.tol);
  d.craving = 0;
  d.tol = Math.min(TUNE.maxTolerance, d.tol + TUNE.toleranceGainPerDose * 1.5);
  d.untilDose = doseInterval(d.tol);
}

export function isRecovered(d: DepState): boolean {
  return d.tol < 0.05 && d.craving < 5;
}

export function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}
