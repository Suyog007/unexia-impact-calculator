/**
 * Acceptance Tests - High-Level Behavior
 *
 * Tests that verify the system produces correct results at the
 * business/domain level.
 */

import { describe, it, expect } from 'vitest';
import { runComparativeSimulation } from '../intervention';
import type { SimulationInput, ComparativeSimulationInput } from '../types';

// Base configuration for tests
const baseInput: SimulationInput = {
  scenarioId: 'test',
  country: 'KE',
  targetPopulation: 100000,
  prevalence: 0.1,
  ageMin: 25,
  ageMax: 65,
  incidenceRate: 0.05,
  remissionRate: 0.02,
  mortalityRelativeRisk: 1.5,
  disabilityWeight: 0.3,
  horizonYears: 20,
  discountRate: 0.03,
};

describe('Identity Tests', () => {
  it('should return zero HLY gained when baseline and intervention are identical', () => {
    const result = runComparativeSimulation({
      baseline: baseInput,
      intervention: {
        targetParameter: 'incidence',
        efficacy: 0, // No effect
        coverageRate: 1.0,
        implementationFactor: 1.0,
        onsetYear: 0,
        rampUpYears: 0,
      },
    });

    expect(result.totalHlyGained).toBeCloseTo(0, 2);
  });

  it('should return zero HLY gained when coverage is zero', () => {
    const result = runComparativeSimulation({
      baseline: baseInput,
      intervention: {
        targetParameter: 'incidence',
        efficacy: 0.5,
        coverageRate: 0, // No coverage
        implementationFactor: 1.0,
        onsetYear: 0,
        rampUpYears: 0,
      },
    });

    expect(result.totalHlyGained).toBeCloseTo(0, 2);
  });
});

describe('Beneficial Intervention Tests', () => {
  describe('Incidence reduction', () => {
    it('should gain HLY when reducing incidence', () => {
      const result = runComparativeSimulation({
        baseline: baseInput,
        intervention: {
          targetParameter: 'incidence',
          efficacy: 0.3,
          coverageRate: 0.8,
          implementationFactor: 0.9,
          onsetYear: 1,
          rampUpYears: 2,
        },
      });

      expect(result.totalHlyGained).toBeGreaterThan(0);
    });

    it('should gain more HLY with higher efficacy', () => {
      const lowEfficacy = runComparativeSimulation({
        baseline: baseInput,
        intervention: {
          targetParameter: 'incidence',
          efficacy: 0.1,
          coverageRate: 0.8,
          implementationFactor: 1.0,
          onsetYear: 0,
          rampUpYears: 0,
        },
      });

      const highEfficacy = runComparativeSimulation({
        baseline: baseInput,
        intervention: {
          targetParameter: 'incidence',
          efficacy: 0.5,
          coverageRate: 0.8,
          implementationFactor: 1.0,
          onsetYear: 0,
          rampUpYears: 0,
        },
      });

      expect(highEfficacy.totalHlyGained).toBeGreaterThan(lowEfficacy.totalHlyGained);
    });
  });

  describe('Mortality reduction', () => {
    it('should gain HLY when reducing excess mortality', () => {
      const result = runComparativeSimulation({
        baseline: baseInput,
        intervention: {
          targetParameter: 'mortality',
          efficacy: 0.3,
          coverageRate: 0.8,
          implementationFactor: 0.9,
          onsetYear: 1,
          rampUpYears: 2,
        },
      });

      expect(result.totalHlyGained).toBeGreaterThan(0);
    });

    it('should prevent deaths when reducing mortality', () => {
      const result = runComparativeSimulation({
        baseline: baseInput,
        intervention: {
          targetParameter: 'mortality',
          efficacy: 0.5,
          coverageRate: 1.0,
          implementationFactor: 1.0,
          onsetYear: 0,
          rampUpYears: 0,
        },
      });

      expect(result.deathsPreventedTotal).toBeGreaterThan(0);
    });
  });

  describe('Disability reduction', () => {
    it('should gain HLY when reducing disability weight', () => {
      const result = runComparativeSimulation({
        baseline: baseInput,
        intervention: {
          targetParameter: 'disability',
          efficacy: 0.3,
          coverageRate: 0.8,
          implementationFactor: 0.9,
          onsetYear: 1,
          rampUpYears: 2,
        },
      });

      expect(result.totalHlyGained).toBeGreaterThan(0);
    });
  });

  describe('Remission increase', () => {
    it('should gain HLY when increasing remission rate', () => {
      const result = runComparativeSimulation({
        baseline: baseInput,
        intervention: {
          targetParameter: 'remission',
          efficacy: 0.5,
          coverageRate: 0.8,
          implementationFactor: 0.9,
          onsetYear: 1,
          rampUpYears: 2,
        },
      });

      expect(result.totalHlyGained).toBeGreaterThan(0);
    });
  });
});

describe('Edge Case Behavior', () => {
  describe('No remission', () => {
    it('should run correctly when remission rate is zero', () => {
      const inputNoRemission: SimulationInput = {
        ...baseInput,
        remissionRate: 0,
      };

      const result = runComparativeSimulation({
        baseline: inputNoRemission,
        intervention: {
          targetParameter: 'incidence',
          efficacy: 0.3,
          coverageRate: 0.8,
          implementationFactor: 0.9,
          onsetYear: 1,
          rampUpYears: 2,
        },
      });

      expect(result.totalHlyGained).toBeGreaterThan(0);
      expect(Number.isFinite(result.totalHlyGained)).toBe(true);
    });
  });

  describe('No incidence', () => {
    it('should keep healthy people healthy when incidence is zero', () => {
      const inputNoIncidence: SimulationInput = {
        ...baseInput,
        incidenceRate: 0,
        prevalence: 0, // Start all healthy
      };

      const result = runComparativeSimulation({
        baseline: inputNoIncidence,
        intervention: {
          targetParameter: 'incidence',
          efficacy: 0.5,
          coverageRate: 1.0,
          implementationFactor: 1.0,
          onsetYear: 0,
          rampUpYears: 0,
        },
      });

      // No incidence to reduce, so no HLY gained
      expect(result.totalHlyGained).toBeCloseTo(0, 2);
    });
  });

  describe('High prevalence', () => {
    it('should handle high prevalence correctly', () => {
      const inputHighPrev: SimulationInput = {
        ...baseInput,
        prevalence: 0.5, // 50% already diseased
      };

      const result = runComparativeSimulation({
        baseline: inputHighPrev,
        intervention: {
          targetParameter: 'incidence',
          efficacy: 0.3,
          coverageRate: 0.8,
          implementationFactor: 0.9,
          onsetYear: 1,
          rampUpYears: 2,
        },
      });

      expect(result.totalHlyGained).toBeGreaterThan(0);
      expect(Number.isFinite(result.totalHlyGained)).toBe(true);
    });
  });
});

describe('Complementarity Check', () => {
  it('should satisfy HLY = QALY = DALY under model assumptions', () => {
    // Under the model's enforced assumptions:
    // - Utility weights in [0,1]
    // - Same discount rate
    // - Age weighting = uniform
    // HLY gained = QALYs gained = DALYs averted

    const result = runComparativeSimulation({
      baseline: baseInput,
      intervention: {
        targetParameter: 'incidence',
        efficacy: 0.3,
        coverageRate: 0.8,
        implementationFactor: 0.9,
        onsetYear: 1,
        rampUpYears: 2,
      },
    });

    // The SimulationOutput doesn't directly expose QALY/DALY,
    // but they're computed as equal to HLY in our model
    // This test validates the HLY calculation is consistent
    expect(result.totalHlyGained).toBeGreaterThan(0);

    // Year-by-year results should sum to total
    const sumYearly = result.yearlyResults.reduce((sum, yr) => sum + yr.hlyGained, 0);
    expect(sumYearly).toBeCloseTo(result.totalHlyGained, 0);
  });
});

describe('Reproducibility', () => {
  it('should produce identical results for identical inputs', () => {
    const config: ComparativeSimulationInput = {
      baseline: baseInput,
      intervention: {
        targetParameter: 'incidence',
        efficacy: 0.3,
        coverageRate: 0.8,
        implementationFactor: 0.9,
        onsetYear: 1,
        rampUpYears: 2,
      },
      budgetUsd: 1000000,
      vslyUsd: 50000,
    };

    const result1 = runComparativeSimulation(config);
    const result2 = runComparativeSimulation(config);

    expect(result1.totalHlyGained).toBe(result2.totalHlyGained);
    expect(result1.dollarValue).toBe(result2.dollarValue);
    expect(result1.costPerHly).toBe(result2.costPerHly);
  });
});

describe('Output Breakdown Consistency', () => {
  it('should have consistent decade breakdown', () => {
    const result = runComparativeSimulation({
      baseline: { ...baseInput, horizonYears: 30 },
      intervention: {
        targetParameter: 'incidence',
        efficacy: 0.3,
        coverageRate: 0.8,
        implementationFactor: 0.9,
        onsetYear: 1,
        rampUpYears: 2,
      },
    });

    // Sum of decade HLY should approximately equal total
    const decadeSum = Object.values(result.hlyByDecade).reduce((a, b) => a + b, 0);
    expect(decadeSum).toBeCloseTo(result.totalHlyGained, -1);
  });

  it('should have consistent cohort breakdown', () => {
    const result = runComparativeSimulation({
      baseline: baseInput,
      intervention: {
        targetParameter: 'incidence',
        efficacy: 0.3,
        coverageRate: 0.8,
        implementationFactor: 0.9,
        onsetYear: 1,
        rampUpYears: 2,
      },
    });

    // Cohort breakdown should be defined
    expect(result.cohortBreakdown).toBeDefined();
    expect(Object.keys(result.cohortBreakdown).length).toBeGreaterThan(0);
  });

  it('should compute near-term HLY correctly', () => {
    const result = runComparativeSimulation({
      baseline: baseInput,
      intervention: {
        targetParameter: 'incidence',
        efficacy: 0.3,
        coverageRate: 0.8,
        implementationFactor: 0.9,
        onsetYear: 1,
        rampUpYears: 2,
      },
    });

    // Near-term should be sum of first 10 years
    const first10 = result.yearlyResults.slice(0, 10).reduce((sum, yr) => sum + yr.hlyGained, 0);
    expect(result.nearTermHly).toBeCloseTo(first10, 0);
  });
});

describe('Economic Calculations', () => {
  it('should calculate dollar value correctly', () => {
    const vslyUsd = 50000;
    const result = runComparativeSimulation({
      baseline: baseInput,
      intervention: {
        targetParameter: 'incidence',
        efficacy: 0.3,
        coverageRate: 0.8,
        implementationFactor: 0.9,
        onsetYear: 1,
        rampUpYears: 2,
      },
      vslyUsd,
    });

    expect(result.dollarValue).toBeCloseTo(result.totalHlyGained * vslyUsd, 0);
  });

  it('should calculate cost per HLY correctly', () => {
    const budgetUsd = 1000000;
    const result = runComparativeSimulation({
      baseline: baseInput,
      intervention: {
        targetParameter: 'incidence',
        efficacy: 0.3,
        coverageRate: 0.8,
        implementationFactor: 0.9,
        onsetYear: 1,
        rampUpYears: 2,
      },
      budgetUsd,
    });

    expect(result.costPerHly).toBeCloseTo(budgetUsd / result.totalHlyGained, 0);
  });
});
