/**
 * Unit Tests - Cell Solver
 *
 * Tests for cell propagation, quadrature integration, and validation.
 */

import { describe, it, expect } from 'vitest';
import {
  solveCell,
  solveCellWithMetadata,
  validateCellResult,
  precomputeExponentials,
  solveCellWithPrecomputed,
  DEFAULT_QUADRATURE_POINTS,
} from '../solver';
import {
  buildTransitionMatrixOneDisease,
  matrixExponential,
  matrixVectorMultiply,
  sumVector,
} from '../math';
import type { CellParametersOneDisease } from '../types';

describe('Cell Solver', () => {
  // Standard test parameters
  const standardParams: CellParametersOneDisease = {
    incidenceHX: 0.05,
    remissionXH: 0.02,
    mortalityH: 0.01,
    mortalityX: 0.03,
    utilityH: 1.0,
    utilityX: 0.7,
  };

  describe('solveCell', () => {
    it('should propagate state using matrix exponential', () => {
      const A = buildTransitionMatrixOneDisease(standardParams);
      const y0 = [1000, 100]; // 1000 healthy, 100 diseased
      const utilities = [1.0, 0.7];

      const result = solveCell(y0, A, utilities);

      // End state should have fewer people (some died)
      const startTotal = sumVector(y0);
      const endTotal = sumVector(result.endState);
      expect(endTotal).toBeLessThan(startTotal);

      // Should have positive values
      expect(result.endState[0]).toBeGreaterThan(0);
      expect(result.endState[1]).toBeGreaterThan(0);
    });

    it('should compute person-time via quadrature', () => {
      const A = buildTransitionMatrixOneDisease(standardParams);
      const y0 = [1000, 100];
      const utilities = [1.0, 0.7];

      const result = solveCell(y0, A, utilities);

      // Person-time should be positive
      expect(result.statePersonTime[0]).toBeGreaterThan(0);
      expect(result.statePersonTime[1]).toBeGreaterThan(0);

      // Person-time should be between start and end state values
      // (it's an integral, so should be in reasonable range)
      const avgH = (y0[0] + result.endState[0]) / 2;
      const avgX = (y0[1] + result.endState[1]) / 2;
      expect(result.statePersonTime[0]).toBeCloseTo(avgH, -1); // Within order of magnitude
      expect(result.statePersonTime[1]).toBeCloseTo(avgX, -1);
    });

    it('should compute utility-adjusted person-time correctly', () => {
      const A = buildTransitionMatrixOneDisease(standardParams);
      const y0 = [1000, 100];
      const utilities = [1.0, 0.7];

      const result = solveCell(y0, A, utilities);

      // L* = Σ(utility[j] * personTime[j])
      const expectedHLY =
        utilities[0] * result.statePersonTime[0] +
        utilities[1] * result.statePersonTime[1];

      expect(result.utilityAdjustedPersonTime).toBeCloseTo(expectedHLY, 6);
    });

    it('should compute deaths by mass balance', () => {
      const A = buildTransitionMatrixOneDisease(standardParams);
      const y0 = [1000, 100];
      const utilities = [1.0, 0.7];

      const result = solveCell(y0, A, utilities);

      // deaths = start_alive - end_alive
      const startAlive = sumVector(y0);
      const endAlive = sumVector(result.endState);
      const expectedDeaths = startAlive - endAlive;

      expect(result.deathsDuringInterval).toBeCloseTo(expectedDeaths, 6);
    });

    it('should handle zero population', () => {
      const A = buildTransitionMatrixOneDisease(standardParams);
      const y0 = [0, 0];
      const utilities = [1.0, 0.7];

      const result = solveCell(y0, A, utilities);

      expect(result.endState[0]).toBe(0);
      expect(result.endState[1]).toBe(0);
      expect(result.statePersonTime[0]).toBe(0);
      expect(result.statePersonTime[1]).toBe(0);
      expect(result.utilityAdjustedPersonTime).toBe(0);
      expect(result.deathsDuringInterval).toBe(0);
    });

    it('should not produce negative states', () => {
      const A = buildTransitionMatrixOneDisease(standardParams);
      const y0 = [1000, 100];
      const utilities = [1.0, 0.7];

      const result = solveCell(y0, A, utilities);

      expect(result.endState[0]).toBeGreaterThanOrEqual(0);
      expect(result.endState[1]).toBeGreaterThanOrEqual(0);
    });
  });

  describe('solveCellWithMetadata', () => {
    it('should include year and age in result', () => {
      const A = buildTransitionMatrixOneDisease(standardParams);
      const y0 = [1000, 100];
      const utilities = [1.0, 0.7];

      const result = solveCellWithMetadata(5, 45, y0, A, utilities);

      expect(result.year).toBe(5);
      expect(result.age).toBe(45);
    });
  });

  describe('validateCellResult', () => {
    it('should pass for valid results', () => {
      const A = buildTransitionMatrixOneDisease(standardParams);
      const y0 = [1000, 100];
      const utilities = [1.0, 0.7];

      const result = solveCell(y0, A, utilities);
      const validation = validateCellResult(result);

      expect(validation.isValid).toBe(true);
      expect(validation.hasNegativeStates).toBe(false);
      expect(validation.utilityExceedsRaw).toBe(false);
      expect(validation.massBalanceError).toBeLessThan(1e-6);
    });

    it('should detect mass balance errors', () => {
      // Create an invalid result manually
      const invalidResult = {
        startState: [1000, 100],
        endState: [900, 90],
        statePersonTime: [950, 95],
        utilityAdjustedPersonTime: 1016.5,
        deathsDuringInterval: 50, // Wrong! Should be 110
      };

      const validation = validateCellResult(invalidResult);

      expect(validation.massBalanceError).toBeGreaterThan(1e-6);
    });

    it('should detect utility exceeding raw person-time', () => {
      // This should never happen with utilities <= 1
      const invalidResult = {
        startState: [1000, 100],
        endState: [900, 90],
        statePersonTime: [950, 95],
        utilityAdjustedPersonTime: 2000, // More than total person-time
        deathsDuringInterval: 110,
      };

      const validation = validateCellResult(invalidResult);

      expect(validation.utilityExceedsRaw).toBe(true);
    });
  });

  describe('Quadrature accuracy', () => {
    it('should be accurate with default 64 quadrature points', () => {
      const A = buildTransitionMatrixOneDisease(standardParams);
      const y0 = [1000, 0]; // Start all healthy
      const utilities = [1.0, 0.7];

      // Run with different quadrature points
      const result64 = solveCell(y0, A, utilities, 64);
      const result128 = solveCell(y0, A, utilities, 128);

      // Should be very close (within 0.1%)
      const diff = Math.abs(
        result128.utilityAdjustedPersonTime - result64.utilityAdjustedPersonTime
      );
      const relDiff = diff / result64.utilityAdjustedPersonTime;

      expect(relDiff).toBeLessThan(0.001);
    });
  });

  describe('precomputeExponentials', () => {
    it('should precompute correct number of matrices', () => {
      const A = buildTransitionMatrixOneDisease(standardParams);
      const exponentials = precomputeExponentials(A, 10);

      // Should have nQuadrature + 1 matrices (0 to nQuadrature inclusive)
      expect(exponentials.length).toBe(11);
    });

    it('should produce same result as regular solver', () => {
      const A = buildTransitionMatrixOneDisease(standardParams);
      const y0 = [1000, 100];
      const utilities = [1.0, 0.7];
      const nQuad = 32;

      const exponentials = precomputeExponentials(A, nQuad);
      const precomputedResult = solveCellWithPrecomputed(y0, exponentials, utilities);
      const regularResult = solveCell(y0, A, utilities, nQuad);

      expect(precomputedResult.endState[0]).toBeCloseTo(regularResult.endState[0], 6);
      expect(precomputedResult.endState[1]).toBeCloseTo(regularResult.endState[1], 6);
      expect(precomputedResult.utilityAdjustedPersonTime).toBeCloseTo(
        regularResult.utilityAdjustedPersonTime,
        6
      );
    });
  });

  describe('Edge cases', () => {
    it('should handle no incidence (i = 0)', () => {
      const params: CellParametersOneDisease = {
        incidenceHX: 0, // No new cases
        remissionXH: 0.02,
        mortalityH: 0.01,
        mortalityX: 0.03,
        utilityH: 1.0,
        utilityX: 0.7,
      };
      const A = buildTransitionMatrixOneDisease(params);
      const y0 = [1000, 0]; // All healthy
      const utilities = [1.0, 0.7];

      const result = solveCell(y0, A, utilities);

      // Should stay all healthy (minus deaths)
      expect(result.endState[1]).toBeCloseTo(0, 6);
    });

    it('should handle no remission (r = 0)', () => {
      const params: CellParametersOneDisease = {
        incidenceHX: 0.05,
        remissionXH: 0, // No recovery
        mortalityH: 0.01,
        mortalityX: 0.03,
        utilityH: 1.0,
        utilityX: 0.7,
      };
      const A = buildTransitionMatrixOneDisease(params);
      const y0 = [1000, 100];
      const utilities = [1.0, 0.7];

      const result = solveCell(y0, A, utilities);

      // Model should still run without errors
      expect(result.endState[0]).toBeGreaterThan(0);
      expect(result.endState[1]).toBeGreaterThan(0);
    });

    it('should handle high mortality', () => {
      const params: CellParametersOneDisease = {
        incidenceHX: 0.05,
        remissionXH: 0.02,
        mortalityH: 0.5, // Very high mortality
        mortalityX: 0.7,
        utilityH: 1.0,
        utilityX: 0.7,
      };
      const A = buildTransitionMatrixOneDisease(params);
      const y0 = [1000, 100];
      const utilities = [1.0, 0.7];

      const result = solveCell(y0, A, utilities);

      // Many deaths expected - at least 200
      expect(result.deathsDuringInterval).toBeGreaterThan(200);
      // Final population should be significantly less than starting 1100
      expect(sumVector(result.endState)).toBeLessThan(800);
    });
  });
});
