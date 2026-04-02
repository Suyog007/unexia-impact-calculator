/**
 * Life Table Engine - Mathematical Utilities
 *
 * Core mathematical functions for the multi-state life table model:
 * - Probability/hazard conversions
 * - Generator matrix construction
 * - Matrix exponential computation
 * - Matrix operations
 */

import { expm, matrix, Matrix } from 'mathjs';
import type { CellParametersOneDisease } from './types';

// ============================================================================
// Probability / Hazard Conversions
// ============================================================================

/**
 * Convert annual probability to instantaneous hazard rate.
 *
 * Formula: λ = -ln(1 - p) / Δt
 *
 * For annual data (Δt = 1): λ = -ln(1 - p)
 *
 * @param p - Annual probability (must be in [0, 1))
 * @param deltaT - Time interval (default: 1 year)
 * @returns Instantaneous hazard rate
 * @throws Error if p is outside valid range
 */
export function probabilityToHazard(p: number, deltaT: number = 1.0): number {
  if (p < 0 || p >= 1) {
    throw new Error(
      `Invalid probability: ${p}. Must be in [0, 1). ` +
      `Probability of 1 implies instant transition.`
    );
  }
  if (deltaT <= 0) {
    throw new Error(`Invalid time interval: ${deltaT}. Must be positive.`);
  }
  if (p === 0) return 0;
  return -Math.log(1 - p) / deltaT;
}

/**
 * Convert instantaneous hazard rate back to annual probability.
 *
 * Formula: p = 1 - e^(-λ × Δt)
 *
 * Useful for validation and output display.
 *
 * @param lambda - Instantaneous hazard rate (must be >= 0)
 * @param deltaT - Time interval (default: 1 year)
 * @returns Annual probability
 * @throws Error if lambda is negative
 */
export function hazardToProbability(lambda: number, deltaT: number = 1.0): number {
  if (lambda < 0) {
    throw new Error(`Invalid hazard rate: ${lambda}. Must be >= 0.`);
  }
  if (deltaT <= 0) {
    throw new Error(`Invalid time interval: ${deltaT}. Must be positive.`);
  }
  if (lambda === 0) return 0;
  return 1 - Math.exp(-lambda * deltaT);
}

/**
 * Validate that hazard-to-probability and probability-to-hazard are consistent.
 *
 * @param value - Original value
 * @param tolerance - Maximum allowed error (default: 1e-12)
 * @returns true if round-trip conversion is within tolerance
 */
export function validateHazardConversion(
  value: number,
  tolerance: number = 1e-12
): boolean {
  if (value < 0 || value >= 1) return false;
  const hazard = probabilityToHazard(value);
  const recovered = hazardToProbability(hazard);
  return Math.abs(recovered - value) < tolerance;
}

// ============================================================================
// Generator Matrix Construction
// ============================================================================

/**
 * Build the 2×2 generator matrix for the one-disease model.
 *
 * States: [Healthy (H), Diseased (X)]
 * Dead is absorbing (implicit outflow)
 *
 * Matrix layout:
 * ```
 * A = [ -(i + μH)    r        ]
 *     [    i      -(r + μX)   ]
 * ```
 *
 * Where:
 * - i = incidence hazard (H → X)
 * - r = remission hazard (X → H)
 * - μH = mortality hazard for healthy
 * - μX = mortality hazard for diseased
 *
 * Column j = total flow OUT of state j (negative on diagonal)
 * Row i (off-diagonal) = flow INTO state i from other states
 *
 * @param params - Cell parameters with all hazard rates
 * @returns 2×2 generator matrix as number[][]
 */
export function buildTransitionMatrixOneDisease(
  params: CellParametersOneDisease
): number[][] {
  const { incidenceHX: i, remissionXH: r, mortalityH: mH, mortalityX: mX } = params;

  // Validate hazards are non-negative
  if (i < 0 || r < 0 || mH < 0 || mX < 0) {
    throw new Error(
      `Invalid hazard rates: i=${i}, r=${r}, mH=${mH}, mX=${mX}. All must be >= 0.`
    );
  }

  // Generator matrix: diagonal = negative sum of outflows, off-diagonal = inflows
  const A: number[][] = [
    [-(i + mH), r],
    [i, -(r + mX)],
  ];

  return A;
}

/**
 * Build an n×n generator matrix for the general multi-state model.
 *
 * @param livingHazards - [source][dest] = transition hazard between living states
 * @param mortalityHazards - [state] = mortality hazard for each state
 * @returns n×n generator matrix
 */
export function buildGeneratorMatrix(
  livingHazards: number[][],
  mortalityHazards: number[]
): number[][] {
  const n = mortalityHazards.length;

  if (livingHazards.length !== n) {
    throw new Error(
      `Dimension mismatch: livingHazards has ${livingHazards.length} rows, ` +
      `but mortalityHazards has ${n} elements.`
    );
  }

  const A: number[][] = Array(n)
    .fill(null)
    .map(() => Array(n).fill(0));

  for (let source = 0; source < n; source++) {
    if (livingHazards[source].length !== n) {
      throw new Error(
        `Row ${source} of livingHazards has ${livingHazards[source].length} elements, expected ${n}.`
      );
    }

    let outflowRate = mortalityHazards[source];

    for (let dest = 0; dest < n; dest++) {
      if (dest === source) continue;

      const hazard = livingHazards[source][dest];
      if (hazard < 0) {
        throw new Error(`Invalid hazard from state ${source} to ${dest}: ${hazard}. Must be >= 0.`);
      }

      // Off-diagonal: inflow to dest from source
      A[dest][source] = hazard;
      outflowRate += hazard;
    }

    // Diagonal: negative sum of all outflows
    A[source][source] = -outflowRate;
  }

  return A;
}

/**
 * Validate generator matrix properties.
 *
 * A valid generator matrix has:
 * 1. All off-diagonal elements >= 0
 * 2. All diagonal elements <= 0
 * 3. Column sums equal the negative diagonal (conservation)
 *
 * @param A - Matrix to validate
 * @param tolerance - Numerical tolerance
 * @returns Object with validation results
 */
export function validateGeneratorMatrix(
  A: number[][],
  tolerance: number = 1e-10
): { isValid: boolean; errors: string[] } {
  const errors: string[] = [];
  const n = A.length;

  for (let i = 0; i < n; i++) {
    if (A[i].length !== n) {
      errors.push(`Row ${i} has ${A[i].length} elements, expected ${n}`);
      continue;
    }

    for (let j = 0; j < n; j++) {
      if (i !== j && A[i][j] < -tolerance) {
        errors.push(`Off-diagonal A[${i}][${j}] = ${A[i][j]} is negative`);
      }
      if (i === j && A[i][j] > tolerance) {
        errors.push(`Diagonal A[${i}][${i}] = ${A[i][j]} is positive`);
      }
    }

    // For open systems with death, the column sum of living transitions
    // should not exceed the absolute value of the diagonal
    let colSum = 0;
    for (let k = 0; k < n; k++) {
      if (k !== i) colSum += A[k][i];
    }
    if (colSum > Math.abs(A[i][i]) + tolerance) {
      errors.push(`Column ${i}: living outflows (${colSum}) exceed total outflow (${Math.abs(A[i][i])})`);
    }
  }

  return { isValid: errors.length === 0, errors };
}

// ============================================================================
// Matrix Exponential
// ============================================================================

/**
 * Compute the matrix exponential e^A.
 *
 * Uses mathjs library for robust numerical computation.
 *
 * @param A - Square matrix as number[][]
 * @returns Matrix exponential as number[][]
 */
export function matrixExponential(A: number[][]): number[][] {
  const n = A.length;
  if (n === 0) return [];

  // Convert to mathjs matrix
  const matA = matrix(A);

  // Compute exponential
  const expA = expm(matA);

  // Convert back to number[][]
  return (expA as Matrix).toArray() as number[][];
}

/**
 * Compute e^(A × τ) for a fractional time step.
 *
 * @param A - Generator matrix
 * @param tau - Time fraction (0 to 1)
 * @returns Matrix exponential at time τ
 */
export function matrixExponentialAtTime(A: number[][], tau: number): number[][] {
  if (tau === 0) {
    // e^0 = I (identity matrix)
    return identityMatrix(A.length);
  }
  if (tau === 1) {
    return matrixExponential(A);
  }

  const scaledA = scaleMatrix(A, tau);
  return matrixExponential(scaledA);
}

// ============================================================================
// Basic Matrix Operations
// ============================================================================

/**
 * Create an identity matrix of size n.
 */
export function identityMatrix(n: number): number[][] {
  const I: number[][] = Array(n)
    .fill(null)
    .map(() => Array(n).fill(0));
  for (let i = 0; i < n; i++) {
    I[i][i] = 1;
  }
  return I;
}

/**
 * Matrix-vector multiplication: M × v
 *
 * @param M - n×n matrix
 * @param v - n-element vector
 * @returns n-element result vector
 */
export function matrixVectorMultiply(M: number[][], v: number[]): number[] {
  const n = v.length;
  if (M.length !== n) {
    throw new Error(`Matrix has ${M.length} rows but vector has ${n} elements`);
  }

  const result = Array(n).fill(0);
  for (let i = 0; i < n; i++) {
    if (M[i].length !== n) {
      throw new Error(`Matrix row ${i} has ${M[i].length} elements, expected ${n}`);
    }
    for (let j = 0; j < n; j++) {
      result[i] += M[i][j] * v[j];
    }
  }
  return result;
}

/**
 * Scale a matrix by a scalar: scalar × A
 *
 * @param A - Matrix to scale
 * @param scalar - Scalar multiplier
 * @returns Scaled matrix
 */
export function scaleMatrix(A: number[][], scalar: number): number[][] {
  return A.map((row) => row.map((val) => val * scalar));
}

/**
 * Add two matrices: A + B
 */
export function addMatrices(A: number[][], B: number[][]): number[][] {
  const n = A.length;
  if (B.length !== n) {
    throw new Error(`Matrix dimension mismatch: A is ${n}×?, B is ${B.length}×?`);
  }

  return A.map((row, i) => row.map((val, j) => val + B[i][j]));
}

/**
 * Sum elements of a vector.
 */
export function sumVector(v: number[]): number {
  return v.reduce((sum, val) => sum + val, 0);
}

// ============================================================================
// Utility Calculations
// ============================================================================

/**
 * Calculate utility weight for diseased state.
 *
 * uX = 1 - disabilityWeight
 *
 * @param disabilityWeight - Disability weight (0-1)
 * @returns Utility weight
 */
export function calculateDiseaseUtility(disabilityWeight: number): number {
  if (disabilityWeight < 0 || disabilityWeight > 1) {
    throw new Error(
      `Invalid disability weight: ${disabilityWeight}. Must be in [0, 1].`
    );
  }
  return 1 - disabilityWeight;
}

/**
 * Calculate excess mortality hazard.
 *
 * μX = μH × RR
 *
 * @param baselineMortality - Background mortality hazard
 * @param relativeRisk - Relative risk (>= 1 for increased mortality)
 * @returns Excess mortality hazard
 */
export function calculateExcessMortality(
  baselineMortality: number,
  relativeRisk: number
): number {
  if (baselineMortality < 0) {
    throw new Error(`Invalid baseline mortality: ${baselineMortality}. Must be >= 0.`);
  }
  if (relativeRisk < 1) {
    throw new Error(
      `Invalid relative risk: ${relativeRisk}. Must be >= 1 (1 = no excess mortality).`
    );
  }
  return baselineMortality * relativeRisk;
}
