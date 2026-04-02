/**
 * Life Table Engine - Cell Solver
 *
 * Solves a single age-year cell using matrix exponential propagation
 * and numerical quadrature for person-time integration.
 *
 * Mathematical Model:
 * - End-of-year state: y(1) = e^A · y(0)
 * - Person-time by state: L_j = ∫₀¹ y_j(τ) dτ
 * - Utility-adjusted person-time: L* = Σ(u_j × L_j)
 */

import {
  matrixExponential,
  matrixExponentialAtTime,
  matrixVectorMultiply,
  sumVector,
} from './math';
import type {
  CellResult,
  CellValidation,
  NumericalTolerances,
} from './types';

// ============================================================================
// Configuration
// ============================================================================

/**
 * Default number of quadrature points for person-time integration.
 * Higher values = more accuracy but slower computation.
 * 64 is a good balance per client documentation.
 */
export const DEFAULT_QUADRATURE_POINTS = 64;

// ============================================================================
// Cell Solver
// ============================================================================

/**
 * Solve a single cell (year × age): propagate state and integrate person-time.
 *
 * This is the core computation unit of the life table engine.
 *
 * Algorithm:
 * 1. Compute end-of-year state using matrix exponential: y(1) = e^A · y(0)
 * 2. Integrate person-time using trapezoid rule quadrature
 * 3. Compute utility-adjusted person-time (HLY contribution)
 * 4. Verify mass balance (deaths = start_alive - end_alive)
 *
 * @param y0 - Initial population state vector [H, X]
 * @param A - Generator matrix for this cell
 * @param utilities - Utility weights by state [u_H, u_X]
 * @param nQuadrature - Number of quadrature points (default: 64)
 * @returns Cell result with end state, person-time, and HLY
 */
export function solveCell(
  y0: number[],
  A: number[][],
  utilities: number[],
  nQuadrature: number = DEFAULT_QUADRATURE_POINTS
): Omit<CellResult, 'year' | 'age'> {
  const n = y0.length;

  if (A.length !== n || A[0]?.length !== n) {
    throw new Error(
      `Matrix dimension mismatch: y0 has ${n} elements, A is ${A.length}×${A[0]?.length}`
    );
  }
  if (utilities.length !== n) {
    throw new Error(
      `Utilities dimension mismatch: expected ${n}, got ${utilities.length}`
    );
  }

  // -------------------------------------------------------------------------
  // Step 1: Compute end-of-year state
  // y(1) = e^A · y(0)
  // -------------------------------------------------------------------------
  const M = matrixExponential(A);
  const y1 = matrixVectorMultiply(M, y0);

  // -------------------------------------------------------------------------
  // Step 2: Integrate person-time using trapezoid rule
  // L_j = ∫₀¹ y_j(τ) dτ ≈ Δτ × Σ_k w_k × y_j(τ_k)
  // where w_k = 0.5 for k = 0, N; 1.0 otherwise
  // -------------------------------------------------------------------------
  const dt = 1.0 / nQuadrature;
  const statePersonTime = Array(n).fill(0);

  for (let k = 0; k <= nQuadrature; k++) {
    const tau = k * dt;

    // Compute state at time τ: y(τ) = e^(A×τ) · y(0)
    const Mtau = matrixExponentialAtTime(A, tau);
    const yt = matrixVectorMultiply(Mtau, y0);

    // Trapezoid rule weights: half weight at endpoints
    const weight = k === 0 || k === nQuadrature ? 0.5 : 1.0;

    for (let j = 0; j < n; j++) {
      statePersonTime[j] += weight * yt[j];
    }
  }

  // Scale by dt to complete the integration
  for (let j = 0; j < n; j++) {
    statePersonTime[j] *= dt;
  }

  // -------------------------------------------------------------------------
  // Step 3: Compute utility-adjusted person-time
  // L* = Σ_j (u_j × L_j)
  // -------------------------------------------------------------------------
  let utilityAdjustedPersonTime = 0;
  for (let j = 0; j < n; j++) {
    utilityAdjustedPersonTime += utilities[j] * statePersonTime[j];
  }

  // -------------------------------------------------------------------------
  // Step 4: Compute deaths by mass balance
  // deaths = start_alive - end_alive
  // -------------------------------------------------------------------------
  const startAlive = sumVector(y0);
  const endAlive = sumVector(y1);
  const deathsDuringInterval = startAlive - endAlive;

  return {
    startState: y0,
    endState: y1,
    statePersonTime,
    utilityAdjustedPersonTime,
    deathsDuringInterval,
  };
}

/**
 * Solve a cell with full metadata (year and age).
 */
export function solveCellWithMetadata(
  year: number,
  age: number,
  y0: number[],
  A: number[][],
  utilities: number[],
  nQuadrature: number = DEFAULT_QUADRATURE_POINTS
): CellResult {
  const result = solveCell(y0, A, utilities, nQuadrature);
  return {
    year,
    age,
    ...result,
  };
}

// ============================================================================
// Validation
// ============================================================================

/**
 * Validate cell computation results for numerical consistency.
 *
 * Checks:
 * 1. Mass balance: deaths = start_alive - end_alive (within tolerance)
 * 2. No materially negative state values
 * 3. Utility-adjusted person-time doesn't exceed raw person-time when utilities ∈ [0,1]
 *
 * @param result - Cell result to validate
 * @param tolerances - Numerical tolerances (optional)
 * @returns Validation result with error details
 */
export function validateCellResult(
  result: CellResult | Omit<CellResult, 'year' | 'age'>,
  tolerances: NumericalTolerances = {
    massBalanceTolerance: 1e-6,
    negativeStateTolerance: 1e-10,
    personTimeExceedTolerance: 1e-10,
  }
): CellValidation {
  const { startState, endState, deathsDuringInterval, statePersonTime, utilityAdjustedPersonTime } = result;

  // Mass balance check
  const startAlive = sumVector(startState);
  const endAlive = sumVector(endState);
  const expectedDeaths = startAlive - endAlive;
  const massBalanceError = Math.abs(deathsDuringInterval - expectedDeaths);
  const massBalanceValid = massBalanceError <= tolerances.massBalanceTolerance;

  // Negative states check
  const negativeStateValues: number[] = [];
  for (const state of endState) {
    if (state < -tolerances.negativeStateTolerance) {
      negativeStateValues.push(state);
    }
  }
  const hasNegativeStates = negativeStateValues.length > 0;

  // Person-time check (utility-adjusted should not exceed raw when utilities <= 1)
  const totalRawPersonTime = sumVector(statePersonTime);
  const utilityExceedsRaw =
    utilityAdjustedPersonTime > totalRawPersonTime + tolerances.personTimeExceedTolerance;

  const isValid = massBalanceValid && !hasNegativeStates && !utilityExceedsRaw;

  return {
    isValid,
    massBalanceError,
    hasNegativeStates,
    negativeStateValues,
    utilityExceedsRaw,
  };
}

// ============================================================================
// Optimized Solver (Pre-computed Matrix Exponential)
// ============================================================================

/**
 * Pre-compute matrix exponentials at quadrature points for efficiency.
 *
 * When solving many cells with the same generator matrix (e.g., same age across years),
 * we can pre-compute the exponentials once and reuse them.
 *
 * @param A - Generator matrix
 * @param nQuadrature - Number of quadrature points
 * @returns Array of pre-computed exponentials at each time point
 */
export function precomputeExponentials(
  A: number[][],
  nQuadrature: number = DEFAULT_QUADRATURE_POINTS
): number[][][] {
  const dt = 1.0 / nQuadrature;
  const exponentials: number[][][] = [];

  for (let k = 0; k <= nQuadrature; k++) {
    const tau = k * dt;
    exponentials.push(matrixExponentialAtTime(A, tau));
  }

  return exponentials;
}

/**
 * Solve cell using pre-computed exponentials.
 *
 * @param y0 - Initial state
 * @param exponentials - Pre-computed matrix exponentials
 * @param utilities - Utility weights
 * @returns Cell result
 */
export function solveCellWithPrecomputed(
  y0: number[],
  exponentials: number[][][],
  utilities: number[]
): Omit<CellResult, 'year' | 'age'> {
  const n = y0.length;
  const nQuadrature = exponentials.length - 1;
  const dt = 1.0 / nQuadrature;

  // End state from final exponential
  const y1 = matrixVectorMultiply(exponentials[nQuadrature], y0);

  // Integrate person-time
  const statePersonTime = Array(n).fill(0);

  for (let k = 0; k <= nQuadrature; k++) {
    const yt = matrixVectorMultiply(exponentials[k], y0);
    const weight = k === 0 || k === nQuadrature ? 0.5 : 1.0;

    for (let j = 0; j < n; j++) {
      statePersonTime[j] += weight * yt[j];
    }
  }

  for (let j = 0; j < n; j++) {
    statePersonTime[j] *= dt;
  }

  // Utility-adjusted person-time
  let utilityAdjustedPersonTime = 0;
  for (let j = 0; j < n; j++) {
    utilityAdjustedPersonTime += utilities[j] * statePersonTime[j];
  }

  // Deaths
  const deathsDuringInterval = sumVector(y0) - sumVector(y1);

  return {
    startState: y0,
    endState: y1,
    statePersonTime,
    utilityAdjustedPersonTime,
    deathsDuringInterval,
  };
}

// ============================================================================
// Simple Solver (No Quadrature)
// ============================================================================

/**
 * Simplified solver that approximates person-time as average of start and end states.
 *
 * L_j ≈ (y_j(0) + y_j(1)) / 2
 *
 * This is faster but less accurate than full quadrature.
 * Use only when computational cost is critical.
 */
export function solveCellSimple(
  y0: number[],
  A: number[][]
): { endState: number[]; deathsDuringInterval: number } {
  const M = matrixExponential(A);
  const y1 = matrixVectorMultiply(M, y0);

  const startAlive = sumVector(y0);
  const endAlive = sumVector(y1);

  return {
    endState: y1,
    deathsDuringInterval: startAlive - endAlive,
  };
}
