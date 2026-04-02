/**
 * Unit Tests - Mathematical Utilities
 *
 * Tests for probability/hazard conversions, matrix construction,
 * and matrix operations.
 */

import { describe, it, expect } from 'vitest';
import {
  probabilityToHazard,
  hazardToProbability,
  validateHazardConversion,
  buildTransitionMatrixOneDisease,
  buildGeneratorMatrix,
  validateGeneratorMatrix,
  matrixExponential,
  matrixVectorMultiply,
  scaleMatrix,
  identityMatrix,
  sumVector,
  calculateDiseaseUtility,
  calculateExcessMortality,
} from '../math';
import type { CellParametersOneDisease } from '../types';

describe('Probability/Hazard Conversions', () => {
  describe('probabilityToHazard', () => {
    it('should return 0 for probability 0', () => {
      expect(probabilityToHazard(0)).toBe(0);
    });

    it('should return finite positive hazard for valid probabilities', () => {
      const testCases = [0.01, 0.1, 0.5, 0.9, 0.99];
      for (const p of testCases) {
        const hazard = probabilityToHazard(p);
        expect(hazard).toBeGreaterThan(0);
        expect(Number.isFinite(hazard)).toBe(true);
      }
    });

    it('should throw for probability < 0', () => {
      expect(() => probabilityToHazard(-0.1)).toThrow();
    });

    it('should throw for probability >= 1', () => {
      expect(() => probabilityToHazard(1)).toThrow();
      expect(() => probabilityToHazard(1.5)).toThrow();
    });

    it('should handle very small probabilities', () => {
      const hazard = probabilityToHazard(0.0001);
      expect(hazard).toBeCloseTo(0.0001, 4);
    });

    it('should handle probabilities close to 1', () => {
      const hazard = probabilityToHazard(0.9999);
      expect(hazard).toBeGreaterThan(5); // ln(1-0.9999) = ln(0.0001) ≈ -9.2
    });
  });

  describe('hazardToProbability', () => {
    it('should return 0 for hazard 0', () => {
      expect(hazardToProbability(0)).toBe(0);
    });

    it('should return valid probability for positive hazards', () => {
      const testCases = [0.01, 0.1, 1, 5, 10];
      for (const lambda of testCases) {
        const prob = hazardToProbability(lambda);
        expect(prob).toBeGreaterThan(0);
        expect(prob).toBeLessThan(1);
      }
    });

    it('should throw for negative hazard', () => {
      expect(() => hazardToProbability(-0.1)).toThrow();
    });
  });

  describe('Round-trip consistency', () => {
    it('should be numerically consistent within tolerance', () => {
      const testProbs = [0.001, 0.01, 0.1, 0.3, 0.5, 0.7, 0.9, 0.99];
      for (const p of testProbs) {
        const hazard = probabilityToHazard(p);
        const recovered = hazardToProbability(hazard);
        expect(recovered).toBeCloseTo(p, 10);
      }
    });

    it('should pass validateHazardConversion', () => {
      const testProbs = [0.001, 0.1, 0.5, 0.9];
      for (const p of testProbs) {
        expect(validateHazardConversion(p)).toBe(true);
      }
    });
  });
});

describe('Generator Matrix Construction', () => {
  describe('buildTransitionMatrixOneDisease', () => {
    it('should build correct 2x2 matrix', () => {
      const params: CellParametersOneDisease = {
        incidenceHX: 0.05,
        remissionXH: 0.02,
        mortalityH: 0.01,
        mortalityX: 0.03,
        utilityH: 1.0,
        utilityX: 0.7,
      };

      const A = buildTransitionMatrixOneDisease(params);

      // Check dimensions
      expect(A.length).toBe(2);
      expect(A[0].length).toBe(2);
      expect(A[1].length).toBe(2);

      // Check matrix layout: A = [-(i + mH), r; i, -(r + mX)]
      expect(A[0][0]).toBeCloseTo(-(0.05 + 0.01), 10); // -(i + mH)
      expect(A[0][1]).toBeCloseTo(0.02, 10); // r
      expect(A[1][0]).toBeCloseTo(0.05, 10); // i
      expect(A[1][1]).toBeCloseTo(-(0.02 + 0.03), 10); // -(r + mX)
    });

    it('should have negative diagonal elements', () => {
      const params: CellParametersOneDisease = {
        incidenceHX: 0.1,
        remissionXH: 0.05,
        mortalityH: 0.02,
        mortalityX: 0.04,
        utilityH: 1.0,
        utilityX: 0.8,
      };

      const A = buildTransitionMatrixOneDisease(params);
      expect(A[0][0]).toBeLessThan(0);
      expect(A[1][1]).toBeLessThan(0);
    });

    it('should have non-negative off-diagonal elements', () => {
      const params: CellParametersOneDisease = {
        incidenceHX: 0.1,
        remissionXH: 0.05,
        mortalityH: 0.02,
        mortalityX: 0.04,
        utilityH: 1.0,
        utilityX: 0.8,
      };

      const A = buildTransitionMatrixOneDisease(params);
      expect(A[0][1]).toBeGreaterThanOrEqual(0);
      expect(A[1][0]).toBeGreaterThanOrEqual(0);
    });

    it('should throw for negative hazards', () => {
      const params: CellParametersOneDisease = {
        incidenceHX: -0.05,
        remissionXH: 0.02,
        mortalityH: 0.01,
        mortalityX: 0.03,
        utilityH: 1.0,
        utilityX: 0.7,
      };

      expect(() => buildTransitionMatrixOneDisease(params)).toThrow();
    });
  });

  describe('buildGeneratorMatrix', () => {
    it('should build correct n×n matrix', () => {
      const livingHazards = [
        [0, 0.05], // H → X
        [0.02, 0], // X → H
      ];
      const mortalityHazards = [0.01, 0.03];

      const A = buildGeneratorMatrix(livingHazards, mortalityHazards);

      expect(A.length).toBe(2);
      expect(A[0][0]).toBeLessThan(0); // Diagonal negative
      expect(A[1][1]).toBeLessThan(0);
      expect(A[0][1]).toBeGreaterThanOrEqual(0); // Off-diagonal non-negative
      expect(A[1][0]).toBeGreaterThanOrEqual(0);
    });

    it('should pass validation', () => {
      const livingHazards = [
        [0, 0.05],
        [0.02, 0],
      ];
      const mortalityHazards = [0.01, 0.03];

      const A = buildGeneratorMatrix(livingHazards, mortalityHazards);
      const validation = validateGeneratorMatrix(A);

      expect(validation.isValid).toBe(true);
      expect(validation.errors).toHaveLength(0);
    });
  });
});

describe('Matrix Exponential', () => {
  it('should return identity for zero matrix', () => {
    const zeroMatrix = [
      [0, 0],
      [0, 0],
    ];

    const result = matrixExponential(zeroMatrix);

    expect(result[0][0]).toBeCloseTo(1, 10);
    expect(result[0][1]).toBeCloseTo(0, 10);
    expect(result[1][0]).toBeCloseTo(0, 10);
    expect(result[1][1]).toBeCloseTo(1, 10);
  });

  it('should preserve identity when applied to identity', () => {
    const I = identityMatrix(2);
    const expI = matrixExponential(I);

    // e^I has e on diagonal, specific off-diagonal values
    expect(expI[0][0]).toBeCloseTo(Math.E, 5);
    expect(expI[1][1]).toBeCloseTo(Math.E, 5);
  });

  it('should produce valid transition probabilities for generator matrix', () => {
    const A = [
      [-0.1, 0.02],
      [0.05, -0.07],
    ];

    const expA = matrixExponential(A);

    // All elements should be non-negative (probabilities)
    for (let i = 0; i < 2; i++) {
      for (let j = 0; j < 2; j++) {
        expect(expA[i][j]).toBeGreaterThanOrEqual(-1e-10);
      }
    }

    // Columns should sum to <= 1 (some probability goes to death)
    const col0Sum = expA[0][0] + expA[1][0];
    const col1Sum = expA[0][1] + expA[1][1];
    expect(col0Sum).toBeLessThanOrEqual(1 + 1e-10);
    expect(col1Sum).toBeLessThanOrEqual(1 + 1e-10);
  });
});

describe('Matrix Operations', () => {
  describe('matrixVectorMultiply', () => {
    it('should multiply correctly', () => {
      const M = [
        [1, 2],
        [3, 4],
      ];
      const v = [5, 6];

      const result = matrixVectorMultiply(M, v);

      expect(result[0]).toBe(1 * 5 + 2 * 6); // 17
      expect(result[1]).toBe(3 * 5 + 4 * 6); // 39
    });

    it('should preserve vector with identity matrix', () => {
      const I = identityMatrix(3);
      const v = [1, 2, 3];

      const result = matrixVectorMultiply(I, v);

      expect(result).toEqual(v);
    });
  });

  describe('scaleMatrix', () => {
    it('should scale all elements', () => {
      const A = [
        [1, 2],
        [3, 4],
      ];

      const result = scaleMatrix(A, 0.5);

      expect(result[0][0]).toBe(0.5);
      expect(result[0][1]).toBe(1);
      expect(result[1][0]).toBe(1.5);
      expect(result[1][1]).toBe(2);
    });

    it('should return zero matrix when scaled by 0', () => {
      const A = [
        [1, 2],
        [3, 4],
      ];

      const result = scaleMatrix(A, 0);

      expect(result[0][0]).toBe(0);
      expect(result[1][1]).toBe(0);
    });
  });

  describe('sumVector', () => {
    it('should sum all elements', () => {
      expect(sumVector([1, 2, 3, 4])).toBe(10);
      expect(sumVector([0, 0, 0])).toBe(0);
      expect(sumVector([-1, 1])).toBe(0);
    });
  });

  describe('identityMatrix', () => {
    it('should create correct identity matrix', () => {
      const I = identityMatrix(3);

      expect(I.length).toBe(3);
      expect(I[0]).toEqual([1, 0, 0]);
      expect(I[1]).toEqual([0, 1, 0]);
      expect(I[2]).toEqual([0, 0, 1]);
    });
  });
});

describe('Utility Calculations', () => {
  describe('calculateDiseaseUtility', () => {
    it('should calculate uX = 1 - disabilityWeight', () => {
      expect(calculateDiseaseUtility(0)).toBe(1);
      expect(calculateDiseaseUtility(0.3)).toBeCloseTo(0.7, 10);
      expect(calculateDiseaseUtility(1)).toBe(0);
    });

    it('should throw for invalid disability weights', () => {
      expect(() => calculateDiseaseUtility(-0.1)).toThrow();
      expect(() => calculateDiseaseUtility(1.1)).toThrow();
    });
  });

  describe('calculateExcessMortality', () => {
    it('should calculate μX = μH × RR', () => {
      expect(calculateExcessMortality(0.01, 1.5)).toBeCloseTo(0.015, 10);
      expect(calculateExcessMortality(0.02, 2.0)).toBeCloseTo(0.04, 10);
    });

    it('should return baseline when RR = 1', () => {
      expect(calculateExcessMortality(0.05, 1.0)).toBe(0.05);
    });

    it('should throw for RR < 1', () => {
      expect(() => calculateExcessMortality(0.01, 0.5)).toThrow();
    });

    it('should throw for negative mortality', () => {
      expect(() => calculateExcessMortality(-0.01, 1.5)).toThrow();
    });
  });
});
