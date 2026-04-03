/**
 * Compliance Tests - Per Implementation Supplement Checklist
 *
 * These tests verify requirements from the impl_supplement.pdf documentation:
 * - Terminal age rule (age 99 prevents survivors beyond 100)
 * - Parameter cube parsing (validation, completeness)
 * - Annual ageing (age a → age a+1, births at age 0)
 * - Baseline/intervention alignment (identical structural shapes)
 * - Perturbation smoothness (small input changes → smooth output changes)
 */

import { describe, it, expect } from 'vitest';
import {
  buildParameterCube,
  initializePopulation,
  runScenario,
  getCellParametersFromCube,
  validateParameterCubeCompleteness,
  TERMINAL_AGE,
  TERMINAL_MORTALITY_HAZARD,
} from '../simulation';
import { applyIntervention, runComparativeSimulation } from '../intervention';
import { hazardToProbability } from '../math';
import type { SimulationInput, ParameterCube, ParameterRecord, InterventionConfig } from '../types';

// ============================================================================
// Test Data
// ============================================================================

const standardInput: SimulationInput = {
  scenarioId: 'compliance-test',
  country: 'KE',
  targetPopulation: 100000,
  prevalence: 0.1,
  ageMin: 25,
  ageMax: 65,
  incidenceRate: 0.05,
  remissionRate: 0.02,
  mortalityRelativeRisk: 1.5,
  disabilityWeight: 0.3,
  horizonYears: 10,
  discountRate: 0.03,
};

// ============================================================================
// Unit Test: Terminal Age Rule
// ============================================================================

describe('Terminal Age Rule', () => {
  describe('TERMINAL_AGE constant', () => {
    it('should be 99', () => {
      expect(TERMINAL_AGE).toBe(99);
    });
  });

  describe('TERMINAL_MORTALITY_HAZARD constant', () => {
    it('should ensure near-complete mortality', () => {
      // Per documentation: "age 99 mortality is fixed at 1 per person-year,
      // so effectively there are no survivors beyond age 100"
      const probability = hazardToProbability(TERMINAL_MORTALITY_HAZARD);
      expect(probability).toBeGreaterThan(0.999);
    });
  });

  describe('buildParameterCube terminal age enforcement', () => {
    it('should set high mortality at age 99 for Healthy state', () => {
      const cube = buildParameterCube(standardInput);

      // Find mortality hazard for age 99
      const mortalityH99 = cube.parameterRecords.find(
        (r) =>
          r.year === 0 &&
          r.age === 99 &&
          r.parameterType === 'mortality_hazard' &&
          r.state === 'Healthy'
      );

      expect(mortalityH99).toBeDefined();
      expect(mortalityH99!.value).toBe(TERMINAL_MORTALITY_HAZARD);
    });

    it('should set high mortality at age 99 for Diseased state', () => {
      const cube = buildParameterCube(standardInput);

      // Find mortality hazard for age 99
      const mortalityX99 = cube.parameterRecords.find(
        (r) =>
          r.year === 0 &&
          r.age === 99 &&
          r.parameterType === 'mortality_hazard' &&
          r.state === 'X'
      );

      expect(mortalityX99).toBeDefined();
      expect(mortalityX99!.value).toBe(TERMINAL_MORTALITY_HAZARD);
    });

    it('should NOT set terminal mortality for ages below 99', () => {
      const cube = buildParameterCube(standardInput);

      // Check mortality at age 98
      const mortality98 = cube.parameterRecords.find(
        (r) =>
          r.year === 0 &&
          r.age === 98 &&
          r.parameterType === 'mortality_hazard' &&
          r.state === 'Healthy'
      );

      expect(mortality98).toBeDefined();
      expect(mortality98!.value).toBeLessThan(TERMINAL_MORTALITY_HAZARD);
    });

    it('should apply terminal mortality across all simulation years', () => {
      const cube = buildParameterCube(standardInput);

      // Check terminal mortality is applied in multiple years
      for (let year = 0; year < standardInput.horizonYears; year++) {
        const mortalityH99 = cube.parameterRecords.find(
          (r) =>
            r.year === year &&
            r.age === 99 &&
            r.parameterType === 'mortality_hazard' &&
            r.state === 'Healthy'
        );
        expect(mortalityH99!.value).toBe(TERMINAL_MORTALITY_HAZARD);
      }
    });
  });

  describe('Simulation terminal age behavior', () => {
    it('should result in near-zero survivors after age 99', () => {
      // Use a simple input to track survival through ages
      const input: SimulationInput = {
        ...standardInput,
        horizonYears: 5,
        targetPopulation: 10000,
        prevalence: 0,
        incidenceRate: 0,
        remissionRate: 0,
        mortalityRelativeRisk: 1.0,
      };

      const population = initializePopulation(input);
      const cube = buildParameterCube(input);
      const result = runScenario('terminal-test', population, cube);

      // After simulation, survivors at terminal age should face massive mortality
      // The cell results for age 99 should show large death counts relative to population
      const age99Cells = result.cells.filter((c) => c.age === 99);

      for (const cell of age99Cells) {
        const survivalRate = (cell.endState[0] + cell.endState[1]) /
          (cell.startState[0] + cell.startState[1] + 0.0001);
        // Near-complete mortality expected at age 99
        expect(survivalRate).toBeLessThan(0.01);
      }
    });
  });
});

// ============================================================================
// Integration Test: Parameter Cube Parsing
// ============================================================================

describe('Parameter Cube Parsing', () => {
  describe('validateParameterCubeCompleteness', () => {
    it('should pass for valid complete cube', () => {
      const cube = buildParameterCube(standardInput);
      const validation = validateParameterCubeCompleteness(cube);

      expect(validation.isValid).toBe(true);
      expect(validation.errors).toHaveLength(0);
      expect(validation.missingCells).toHaveLength(0);
    });

    it('should detect missing transition hazards', () => {
      const cube = buildParameterCube(standardInput);

      // Remove some transition hazard records
      cube.parameterRecords = cube.parameterRecords.filter(
        (r) =>
          !(
            r.year === 0 &&
            r.age === 50 &&
            r.parameterType === 'transition_hazard'
          )
      );

      const validation = validateParameterCubeCompleteness(cube);

      expect(validation.isValid).toBe(false);
      expect(validation.missingCells.length).toBeGreaterThan(0);
      expect(
        validation.missingCells.some(
          (c) => c.year === 0 && c.age === 50 && c.parameterType === 'transition_hazard'
        )
      ).toBe(true);
    });

    it('should detect missing mortality hazards', () => {
      const cube = buildParameterCube(standardInput);

      // Remove mortality hazard for specific cell
      cube.parameterRecords = cube.parameterRecords.filter(
        (r) =>
          !(
            r.year === 5 &&
            r.age === 30 &&
            r.parameterType === 'mortality_hazard'
          )
      );

      const validation = validateParameterCubeCompleteness(cube);

      expect(validation.isValid).toBe(false);
      expect(
        validation.missingCells.some(
          (c) => c.year === 5 && c.age === 30 && c.parameterType === 'mortality_hazard'
        )
      ).toBe(true);
    });

    it('should detect missing utility weights', () => {
      const cube = buildParameterCube(standardInput);

      // Remove utility weight for specific cell
      cube.parameterRecords = cube.parameterRecords.filter(
        (r) =>
          !(
            r.year === 3 &&
            r.age === 60 &&
            r.parameterType === 'utility_weight'
          )
      );

      const validation = validateParameterCubeCompleteness(cube);

      expect(validation.isValid).toBe(false);
      expect(
        validation.missingCells.some(
          (c) => c.year === 3 && c.age === 60 && c.parameterType === 'utility_weight'
        )
      ).toBe(true);
    });

    it('should reject cube with empty scenarioId', () => {
      const cube = buildParameterCube(standardInput);
      cube.scenarioId = '';

      const validation = validateParameterCubeCompleteness(cube);

      expect(validation.isValid).toBe(false);
      expect(validation.errors.some((e) => e.includes('scenarioId'))).toBe(true);
    });

    it('should reject cube with invalid horizonYears', () => {
      const cube = buildParameterCube(standardInput);
      cube.horizonYears = 0;

      const validation = validateParameterCubeCompleteness(cube);

      expect(validation.isValid).toBe(false);
      expect(validation.errors.some((e) => e.includes('horizonYears'))).toBe(true);
    });

    it('should reject cube with insufficient living states', () => {
      const cube = buildParameterCube(standardInput);
      cube.livingStates = ['Healthy']; // Only 1 state

      const validation = validateParameterCubeCompleteness(cube);

      expect(validation.isValid).toBe(false);
      expect(validation.errors.some((e) => e.includes('livingStates'))).toBe(true);
    });
  });

  describe('getCellParametersFromCube', () => {
    it('should extract parameters for valid year/age combination', () => {
      const cube = buildParameterCube(standardInput);
      const params = getCellParametersFromCube(cube, 0, 40);

      expect(params.incidenceHX).toBeGreaterThan(0);
      expect(params.remissionXH).toBeGreaterThan(0);
      expect(params.mortalityH).toBeGreaterThan(0);
      expect(params.mortalityX).toBeGreaterThan(0);
      expect(params.utilityH).toBe(1.0);
      expect(params.utilityX).toBeGreaterThan(0);
      expect(params.utilityX).toBeLessThan(1.0);
    });

    it('should return default values for missing parameters', () => {
      const cube = buildParameterCube(standardInput);

      // Remove incidence hazard
      cube.parameterRecords = cube.parameterRecords.filter(
        (r) =>
          !(
            r.year === 0 &&
            r.age === 30 &&
            r.parameterType === 'transition_hazard' &&
            r.sourceState === 'Healthy' &&
            r.destState === 'X'
          )
      );

      const params = getCellParametersFromCube(cube, 0, 30);

      // Should return default 0 for missing incidence
      expect(params.incidenceHX).toBe(0);
      // Other parameters should still be present
      expect(params.remissionXH).toBeGreaterThan(0);
    });
  });

  describe('Sex dimension filtering', () => {
    it('should prefer sex-specific records when available', () => {
      const cube = buildParameterCube(standardInput);
      cube.sexDimensionEnabled = true;

      // Add sex-specific records
      const year = 0;
      const age = 30;

      // Remove existing records for this cell
      cube.parameterRecords = cube.parameterRecords.filter(
        (r) => !(r.year === year && r.age === age)
      );

      // Add male-specific record with different value
      cube.parameterRecords.push({
        year,
        age,
        parameterType: 'transition_hazard',
        sourceState: 'Healthy',
        destState: 'X',
        value: 0.1,
        sex: 'male',
      });

      // Add female-specific record with different value
      cube.parameterRecords.push({
        year,
        age,
        parameterType: 'transition_hazard',
        sourceState: 'Healthy',
        destState: 'X',
        value: 0.05,
        sex: 'female',
      });

      // Add sex-neutral record
      cube.parameterRecords.push({
        year,
        age,
        parameterType: 'transition_hazard',
        sourceState: 'Healthy',
        destState: 'X',
        value: 0.075,
        sex: null,
      });

      // Add remaining required records for this cell (remission, mortality, utility)
      cube.parameterRecords.push({
        year,
        age,
        parameterType: 'transition_hazard',
        sourceState: 'X',
        destState: 'Healthy',
        value: 0.02,
        sex: null,
      });
      cube.parameterRecords.push({
        year,
        age,
        parameterType: 'mortality_hazard',
        state: 'Healthy',
        value: 0.01,
        sex: null,
      });
      cube.parameterRecords.push({
        year,
        age,
        parameterType: 'mortality_hazard',
        state: 'X',
        value: 0.02,
        sex: null,
      });
      cube.parameterRecords.push({
        year,
        age,
        parameterType: 'utility_weight',
        state: 'Healthy',
        value: 1.0,
        sex: null,
      });
      cube.parameterRecords.push({
        year,
        age,
        parameterType: 'utility_weight',
        state: 'X',
        value: 0.7,
        sex: null,
      });

      // Query with male sex - should get male-specific value
      const maleParams = getCellParametersFromCube(cube, year, age, 'male');
      expect(maleParams.incidenceHX).toBe(0.1);

      // Query with female sex - should get female-specific value
      const femaleParams = getCellParametersFromCube(cube, year, age, 'female');
      expect(femaleParams.incidenceHX).toBe(0.05);
    });

    it('should fall back to sex-neutral when sex-specific not available', () => {
      const cube = buildParameterCube(standardInput);
      cube.sexDimensionEnabled = true;

      // Default cube has sex-neutral records
      const params = getCellParametersFromCube(cube, 0, 30, 'male');

      // Should still get valid parameters
      expect(params.incidenceHX).toBeGreaterThan(0);
    });
  });
});

// ============================================================================
// Integration Test: Annual Ageing
// ============================================================================

describe('Annual Ageing', () => {
  describe('Age progression mechanics', () => {
    it('should move survivors from age a to age a+1', () => {
      // Use input with no disease transitions to isolate ageing behavior
      const input: SimulationInput = {
        ...standardInput,
        horizonYears: 2,
        incidenceRate: 0,
        remissionRate: 0,
        prevalence: 0,
        mortalityRelativeRisk: 1.0,
      };

      const population = initializePopulation(input);
      const cube = buildParameterCube(input);

      // Get initial population at a specific age
      const initialAge30Pop = population[30].living[0] + population[30].living[1];

      const result = runScenario('ageing-test', population, cube);

      // After year 1, survivors from age 30 should now be counted at age 31
      // We can verify this by checking the cells - year 1, age 31 should have
      // a starting population that came from year 0, age 30 survivors
      const year0Age30Cell = result.cells.find((c) => c.year === 0 && c.age === 30);
      const year1Age31Cell = result.cells.find((c) => c.year === 1 && c.age === 31);

      if (year0Age30Cell && year1Age31Cell) {
        // Year 1, age 31 starts with survivors from year 0, age 30
        const year0Age30Survivors = year0Age30Cell.endState[0] + year0Age30Cell.endState[1];
        const year1Age31Starts = year1Age31Cell.startState[0] + year1Age31Cell.startState[1];

        expect(year1Age31Starts).toBeCloseTo(year0Age30Survivors, 2);
      }
    });

    it('should properly handle births at age 0', () => {
      const input: SimulationInput = {
        ...standardInput,
        horizonYears: 3,
        incidenceRate: 0,
        remissionRate: 0,
        prevalence: 0,
      };

      const population = initializePopulation(input);
      const cube = buildParameterCube(input);

      // Annual births of 1000
      const birthsByYear = [0, 1000, 1000];

      const result = runScenario('births-test', population, cube, birthsByYear);

      // Year 1 and year 2 age 0 cells should show births entering
      const year1Age0Cell = result.cells.find((c) => c.year === 1 && c.age === 0);
      const year2Age0Cell = result.cells.find((c) => c.year === 2 && c.age === 0);

      if (year1Age0Cell) {
        // Year 1 age 0 starts with births
        expect(year1Age0Cell.startState[0]).toBe(1000); // Healthy
        expect(year1Age0Cell.startState[1]).toBe(0); // Diseased
      }

      if (year2Age0Cell) {
        expect(year2Age0Cell.startState[0]).toBe(1000);
        expect(year2Age0Cell.startState[1]).toBe(0);
      }
    });

    it('should not allow population to survive beyond age 99', () => {
      const input: SimulationInput = {
        ...standardInput,
        horizonYears: 5,
      };

      const population = initializePopulation(input);
      const cube = buildParameterCube(input);
      const result = runScenario('terminal-ageing', population, cube);

      // All cells at age 99 should show near-complete mortality
      const age99Cells = result.cells.filter((c) => c.age === 99);

      for (const cell of age99Cells) {
        const startPop = cell.startState[0] + cell.startState[1];
        if (startPop > 0) {
          const endPop = cell.endState[0] + cell.endState[1];
          const survivalRate = endPop / startPop;
          expect(survivalRate).toBeLessThan(0.01);
        }
      }
    });
  });
});

// ============================================================================
// Integration Test: Baseline/Intervention Alignment
// ============================================================================

describe('Baseline/Intervention Alignment', () => {
  describe('Structural alignment', () => {
    it('should produce identical cube structures between baseline and intervention', () => {
      const baselineCube = buildParameterCube(standardInput);

      const intervention: InterventionConfig = {
        targetParameter: 'incidence',
        efficacy: 0.3,
        coverageRate: 0.8,
        implementationFactor: 0.9,
        onsetYear: 2,
        rampUpYears: 3,
      };

      const interventionCube = applyIntervention(baselineCube, intervention);

      // Same structural dimensions
      expect(interventionCube.horizonYears).toBe(baselineCube.horizonYears);
      expect(interventionCube.maxAge).toBe(baselineCube.maxAge);
      expect(interventionCube.livingStates).toEqual(baselineCube.livingStates);
      expect(interventionCube.parameterRecords.length).toBe(
        baselineCube.parameterRecords.length
      );
    });

    it('should have identical year/age combinations in both cubes', () => {
      const baselineCube = buildParameterCube(standardInput);

      const intervention: InterventionConfig = {
        targetParameter: 'incidence',
        efficacy: 0.5,
        coverageRate: 1.0,
        implementationFactor: 1.0,
        onsetYear: 0,
        rampUpYears: 0,
      };

      const interventionCube = applyIntervention(baselineCube, intervention);

      // Create sets of (year, age) combinations
      const baselineKeys = new Set(
        baselineCube.parameterRecords.map((r) => `${r.year}:${r.age}`)
      );
      const interventionKeys = new Set(
        interventionCube.parameterRecords.map((r) => `${r.year}:${r.age}`)
      );

      // Should be identical
      expect(interventionKeys).toEqual(baselineKeys);
    });

    it('should only modify targeted parameter, leaving others unchanged', () => {
      const baselineCube = buildParameterCube(standardInput);

      const intervention: InterventionConfig = {
        targetParameter: 'incidence',
        efficacy: 0.5,
        coverageRate: 1.0,
        implementationFactor: 1.0,
        onsetYear: 0,
        rampUpYears: 0,
      };

      const interventionCube = applyIntervention(baselineCube, intervention);

      // Check that remission hazards are unchanged
      for (let year = 0; year < standardInput.horizonYears; year++) {
        for (let age = 0; age < 100; age++) {
          const baseRemission = baselineCube.parameterRecords.find(
            (r) =>
              r.year === year &&
              r.age === age &&
              r.parameterType === 'transition_hazard' &&
              r.sourceState === 'X' &&
              r.destState === 'Healthy'
          );
          const intRemission = interventionCube.parameterRecords.find(
            (r) =>
              r.year === year &&
              r.age === age &&
              r.parameterType === 'transition_hazard' &&
              r.sourceState === 'X' &&
              r.destState === 'Healthy'
          );

          expect(intRemission!.value).toBe(baseRemission!.value);
        }
      }

      // Check that mortality hazards are unchanged
      const baseMortality = baselineCube.parameterRecords.find(
        (r) =>
          r.year === 5 &&
          r.age === 50 &&
          r.parameterType === 'mortality_hazard' &&
          r.state === 'Healthy'
      );
      const intMortality = interventionCube.parameterRecords.find(
        (r) =>
          r.year === 5 &&
          r.age === 50 &&
          r.parameterType === 'mortality_hazard' &&
          r.state === 'Healthy'
      );

      expect(intMortality!.value).toBe(baseMortality!.value);
    });

    it('should produce simulation results with matching year arrays', () => {
      const result = runComparativeSimulation({
        baseline: standardInput,
        intervention: {
          targetParameter: 'incidence',
          efficacy: 0.2,
          coverageRate: 0.8,
          implementationFactor: 0.9,
          onsetYear: 1,
          rampUpYears: 2,
        },
        budgetUsd: 1000000,
        vslyUsd: 50000,
      });

      // Yearly results should have same length as horizon
      expect(result.yearlyResults.length).toBe(standardInput.horizonYears);

      // Each yearly result should have all required fields
      for (const yearly of result.yearlyResults) {
        expect(typeof yearly.year).toBe('number');
        expect(typeof yearly.baselineHly).toBe('number');
        expect(typeof yearly.interventionHly).toBe('number');
        expect(typeof yearly.hlyGained).toBe('number');
      }
    });
  });
});

// ============================================================================
// Numerical Test: Perturbation Smoothness
// ============================================================================

describe('Perturbation Smoothness', () => {
  describe('Small input perturbations produce smooth output changes', () => {
    it('should produce proportionally small HLY changes for small efficacy changes', () => {
      const baseResult = runComparativeSimulation({
        baseline: standardInput,
        intervention: {
          targetParameter: 'incidence',
          efficacy: 0.10,
          coverageRate: 0.8,
          implementationFactor: 0.9,
          onsetYear: 1,
          rampUpYears: 2,
        },
        budgetUsd: 1000000,
        vslyUsd: 50000,
      });

      const perturbedResult = runComparativeSimulation({
        baseline: standardInput,
        intervention: {
          targetParameter: 'incidence',
          efficacy: 0.11, // 10% increase in efficacy
          coverageRate: 0.8,
          implementationFactor: 0.9,
          onsetYear: 1,
          rampUpYears: 2,
        },
        budgetUsd: 1000000,
        vslyUsd: 50000,
      });

      const hlyChange = Math.abs(
        perturbedResult.totalHlyGained - baseResult.totalHlyGained
      );
      const relativeChange = hlyChange / baseResult.totalHlyGained;

      // A 10% increase in efficacy should produce a reasonable change
      // but not more than ~20% change in HLY (smooth response)
      expect(relativeChange).toBeLessThan(0.2);
      expect(relativeChange).toBeGreaterThan(0); // Some change expected
    });

    it('should produce proportionally small HLY changes for small coverage changes', () => {
      const baseResult = runComparativeSimulation({
        baseline: standardInput,
        intervention: {
          targetParameter: 'incidence',
          efficacy: 0.2,
          coverageRate: 0.80,
          implementationFactor: 0.9,
          onsetYear: 1,
          rampUpYears: 2,
        },
        budgetUsd: 1000000,
        vslyUsd: 50000,
      });

      const perturbedResult = runComparativeSimulation({
        baseline: standardInput,
        intervention: {
          targetParameter: 'incidence',
          efficacy: 0.2,
          coverageRate: 0.81, // ~1.25% increase in coverage
          implementationFactor: 0.9,
          onsetYear: 1,
          rampUpYears: 2,
        },
        budgetUsd: 1000000,
        vslyUsd: 50000,
      });

      const hlyChange = Math.abs(
        perturbedResult.totalHlyGained - baseResult.totalHlyGained
      );
      const relativeChange = hlyChange / baseResult.totalHlyGained;

      // A ~1% increase in coverage should produce small change
      expect(relativeChange).toBeLessThan(0.05);
    });

    it('should produce monotonic HLY increases for increasing efficacy', () => {
      const efficacies = [0.05, 0.10, 0.15, 0.20, 0.25];
      const hlyGainedValues: number[] = [];

      for (const efficacy of efficacies) {
        const result = runComparativeSimulation({
          baseline: standardInput,
          intervention: {
            targetParameter: 'incidence',
            efficacy,
            coverageRate: 0.8,
            implementationFactor: 0.9,
            onsetYear: 1,
            rampUpYears: 2,
          },
          budgetUsd: 1000000,
          vslyUsd: 50000,
        });
        hlyGainedValues.push(result.totalHlyGained);
      }

      // Each value should be greater than the previous (monotonically increasing)
      for (let i = 1; i < hlyGainedValues.length; i++) {
        expect(hlyGainedValues[i]).toBeGreaterThan(hlyGainedValues[i - 1]);
      }
    });

    it('should produce monotonic HLY increases for increasing coverage', () => {
      const coverages = [0.50, 0.60, 0.70, 0.80, 0.90];
      const hlyGainedValues: number[] = [];

      for (const coverage of coverages) {
        const result = runComparativeSimulation({
          baseline: standardInput,
          intervention: {
            targetParameter: 'incidence',
            efficacy: 0.2,
            coverageRate: coverage,
            implementationFactor: 0.9,
            onsetYear: 1,
            rampUpYears: 2,
          },
          budgetUsd: 1000000,
          vslyUsd: 50000,
        });
        hlyGainedValues.push(result.totalHlyGained);
      }

      // Each value should be greater than or equal to the previous
      for (let i = 1; i < hlyGainedValues.length; i++) {
        expect(hlyGainedValues[i]).toBeGreaterThanOrEqual(hlyGainedValues[i - 1]);
      }
    });

    it('should produce smooth cost-per-HLY changes for budget perturbations', () => {
      const baseBudget = 1000000;
      const budgets = [
        baseBudget * 0.9,
        baseBudget,
        baseBudget * 1.1,
        baseBudget * 1.2,
      ];
      const costPerHlyValues: number[] = [];

      for (const budget of budgets) {
        const result = runComparativeSimulation({
          baseline: standardInput,
          intervention: {
            targetParameter: 'incidence',
            efficacy: 0.2,
            coverageRate: 0.8,
            implementationFactor: 0.9,
            onsetYear: 1,
            rampUpYears: 2,
          },
          budgetUsd: budget,
          vslyUsd: 50000,
        });
        costPerHlyValues.push(result.costPerHly);
      }

      // Cost per HLY should increase linearly with budget (HLY is constant)
      // Check that the ratio of cost per HLY matches ratio of budgets
      for (let i = 1; i < costPerHlyValues.length; i++) {
        const budgetRatio = budgets[i] / budgets[i - 1];
        const costRatio = costPerHlyValues[i] / costPerHlyValues[i - 1];
        expect(costRatio).toBeCloseTo(budgetRatio, 2);
      }
    });
  });

  describe('Edge cases should not cause discontinuities', () => {
    it('should handle very small efficacy without errors', () => {
      const result = runComparativeSimulation({
        baseline: standardInput,
        intervention: {
          targetParameter: 'incidence',
          efficacy: 0.001, // Very small efficacy
          coverageRate: 0.8,
          implementationFactor: 0.9,
          onsetYear: 1,
          rampUpYears: 2,
        },
        budgetUsd: 1000000,
        vslyUsd: 50000,
      });

      expect(result.totalHlyGained).toBeGreaterThan(0);
      expect(Number.isFinite(result.costPerHly)).toBe(true);
    });

    it('should handle very high efficacy without errors', () => {
      const result = runComparativeSimulation({
        baseline: standardInput,
        intervention: {
          targetParameter: 'incidence',
          efficacy: 0.99, // Very high efficacy
          coverageRate: 0.8,
          implementationFactor: 0.9,
          onsetYear: 1,
          rampUpYears: 2,
        },
        budgetUsd: 1000000,
        vslyUsd: 50000,
      });

      expect(result.totalHlyGained).toBeGreaterThan(0);
      expect(Number.isFinite(result.costPerHly)).toBe(true);
    });

    it('should transition smoothly across ramp-up years', () => {
      // Test that there are no discontinuities at ramp-up boundaries
      const result = runComparativeSimulation({
        baseline: standardInput,
        intervention: {
          targetParameter: 'incidence',
          efficacy: 0.3,
          coverageRate: 0.8,
          implementationFactor: 0.9,
          onsetYear: 2,
          rampUpYears: 3,
        },
        budgetUsd: 1000000,
        vslyUsd: 50000,
      });

      // Check year-over-year HLY gains don't have sudden jumps
      const yearlyHlyGained = result.yearlyResults.map((r) => r.hlyGained);

      // The changes between consecutive years should be gradual
      // (no sudden 10x jumps or similar discontinuities)
      for (let i = 1; i < yearlyHlyGained.length; i++) {
        if (yearlyHlyGained[i - 1] > 0) {
          const ratio = yearlyHlyGained[i] / yearlyHlyGained[i - 1];
          // Allow for reasonable variation but not extreme jumps
          expect(ratio).toBeGreaterThan(0);
          expect(ratio).toBeLessThan(10);
        }
      }
    });
  });
});
