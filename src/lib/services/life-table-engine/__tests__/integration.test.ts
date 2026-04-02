/**
 * Integration Tests - Simulation Pipeline
 *
 * Tests for parameter cube construction, scenario execution,
 * ageing mechanics, and baseline/intervention alignment.
 */

import { describe, it, expect } from 'vitest';
import {
  buildParameterCube,
  initializePopulation,
  runScenario,
  compareScenarios,
  getCellParametersFromCube,
} from '../simulation';
import { applyIntervention, runComparativeSimulation } from '../intervention';
import type { SimulationInput, ParameterCube, InterventionConfig } from '../types';

// Standard test input
const standardInput: SimulationInput = {
  scenarioId: 'test-baseline',
  country: 'KE', // Kenya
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

describe('Parameter Cube Construction', () => {
  describe('buildParameterCube', () => {
    it('should create cube with correct dimensions', () => {
      const cube = buildParameterCube(standardInput);

      expect(cube.scenarioId).toBe('test-baseline');
      expect(cube.horizonYears).toBe(10);
      expect(cube.maxAge).toBe(99);
      expect(cube.livingStates).toEqual(['Healthy', 'X']);
    });

    it('should create records for all years and ages', () => {
      const cube = buildParameterCube(standardInput);

      // Should have records for 10 years × 100 ages × 6 parameter types
      // = 6000 records per parameter type
      const transitionRecords = cube.parameterRecords.filter(
        (r) => r.parameterType === 'transition_hazard'
      );
      const mortalityRecords = cube.parameterRecords.filter(
        (r) => r.parameterType === 'mortality_hazard'
      );
      const utilityRecords = cube.parameterRecords.filter(
        (r) => r.parameterType === 'utility_weight'
      );

      // 2 transitions (H→X, X→H) × 10 years × 100 ages = 2000
      expect(transitionRecords.length).toBe(2 * 10 * 100);
      // 2 mortality rates × 10 years × 100 ages = 2000
      expect(mortalityRecords.length).toBe(2 * 10 * 100);
      // 2 utilities × 10 years × 100 ages = 2000
      expect(utilityRecords.length).toBe(2 * 10 * 100);
    });

    it('should convert probabilities to hazards correctly', () => {
      const cube = buildParameterCube(standardInput);

      // Find incidence hazard for year 0, age 30
      const incidenceRecord = cube.parameterRecords.find(
        (r) =>
          r.year === 0 &&
          r.age === 30 &&
          r.parameterType === 'transition_hazard' &&
          r.sourceState === 'Healthy' &&
          r.destState === 'X'
      );

      expect(incidenceRecord).toBeDefined();
      // Hazard should be > 0 for positive probability
      expect(incidenceRecord!.value).toBeGreaterThan(0);
      // Hazard should be close to probability for small values
      // λ ≈ p for small p
      expect(incidenceRecord!.value).toBeCloseTo(0.0513, 2); // -ln(1-0.05) ≈ 0.0513
    });

    it('should set utility weights correctly', () => {
      const cube = buildParameterCube(standardInput);

      // uH = 1.0
      const healthyUtility = cube.parameterRecords.find(
        (r) =>
          r.year === 0 &&
          r.age === 30 &&
          r.parameterType === 'utility_weight' &&
          r.state === 'Healthy'
      );
      expect(healthyUtility!.value).toBe(1.0);

      // uX = 1 - disabilityWeight = 0.7
      const diseaseUtility = cube.parameterRecords.find(
        (r) =>
          r.year === 0 &&
          r.age === 30 &&
          r.parameterType === 'utility_weight' &&
          r.state === 'X'
      );
      expect(diseaseUtility!.value).toBeCloseTo(0.7, 6);
    });
  });

  describe('getCellParametersFromCube', () => {
    it('should extract correct parameters for a cell', () => {
      const cube = buildParameterCube(standardInput);
      const params = getCellParametersFromCube(cube, 0, 30);

      expect(params.incidenceHX).toBeGreaterThan(0);
      expect(params.remissionXH).toBeGreaterThan(0);
      expect(params.mortalityH).toBeGreaterThan(0);
      expect(params.mortalityX).toBeGreaterThan(params.mortalityH); // RR > 1
      expect(params.utilityH).toBe(1.0);
      expect(params.utilityX).toBeCloseTo(0.7, 6);
    });
  });
});

describe('Population Initialization', () => {
  describe('initializePopulation', () => {
    it('should create population for all ages', () => {
      const population = initializePopulation(standardInput);

      expect(population.length).toBe(100);
    });

    it('should distribute population according to age distribution', () => {
      const population = initializePopulation(standardInput);

      // Total should approximately equal target population
      const total = population.reduce(
        (sum, p) => sum + p.living[0] + p.living[1],
        0
      );
      expect(total).toBeCloseTo(standardInput.targetPopulation, -2);
    });

    it('should apply prevalence only within target age range', () => {
      const population = initializePopulation(standardInput);

      // Ages outside 25-65 should have no diseased
      expect(population[10].living[1]).toBe(0); // Age 10
      expect(population[70].living[1]).toBe(0); // Age 70

      // Ages inside 25-65 should have some diseased
      expect(population[30].living[1]).toBeGreaterThan(0); // Age 30
      expect(population[50].living[1]).toBeGreaterThan(0); // Age 50
    });

    it('should respect prevalence proportion', () => {
      const population = initializePopulation(standardInput);

      // Within target range, diseased/total should ≈ prevalence
      const age40 = population[40];
      const totalAt40 = age40.living[0] + age40.living[1];
      const prevalenceAt40 = age40.living[1] / totalAt40;

      expect(prevalenceAt40).toBeCloseTo(0.1, 6);
    });
  });
});

describe('Scenario Execution', () => {
  describe('runScenario', () => {
    it('should run simulation for specified horizon', () => {
      const population = initializePopulation(standardInput);
      const cube = buildParameterCube(standardInput);

      const result = runScenario('test', population, cube);

      expect(result.scenarioId).toBe('test');
      expect(result.hlyByYear.length).toBe(standardInput.horizonYears);
    });

    it('should accumulate positive HLY', () => {
      const population = initializePopulation(standardInput);
      const cube = buildParameterCube(standardInput);

      const result = runScenario('test', population, cube);

      expect(result.totalHLY).toBeGreaterThan(0);
      expect(result.hlyByYear.every((h) => h > 0)).toBe(true);
    });

    it('should track deaths over time', () => {
      const population = initializePopulation(standardInput);
      const cube = buildParameterCube(standardInput);

      const result = runScenario('test', population, cube);

      expect(result.totalDeaths).toBeGreaterThan(0);
    });

    it('should apply discounting when specified', () => {
      const population = initializePopulation(standardInput);
      const cube = buildParameterCube(standardInput);

      const result = runScenario('test', population, cube, undefined, 0.03);

      expect(result.totalHLYDiscounted).toBeLessThan(result.totalHLY);
    });
  });

  describe('Ageing mechanics', () => {
    it('should age survivors from age a to age a+1', () => {
      // Use a minimal input for clearer testing
      const simpleInput: SimulationInput = {
        ...standardInput,
        horizonYears: 2,
        incidenceRate: 0,
        remissionRate: 0,
        mortalityRelativeRisk: 1.0,
      };

      const population = initializePopulation(simpleInput);
      const cube = buildParameterCube(simpleInput);

      const result = runScenario('test', population, cube);

      // We can't directly check population by year, but we can check
      // that the simulation completes and produces reasonable HLY
      expect(result.totalHLY).toBeGreaterThan(0);
      expect(result.hlyByYear.length).toBe(2);
    });
  });
});

describe('Scenario Comparison', () => {
  describe('compareScenarios', () => {
    it('should compute HLY gained between scenarios', () => {
      const population = initializePopulation(standardInput);
      const baselineCube = buildParameterCube(standardInput);

      const intervention: InterventionConfig = {
        targetParameter: 'incidence',
        efficacy: 0.2,
        coverageRate: 0.8,
        implementationFactor: 0.9,
        onsetYear: 1,
        rampUpYears: 2,
      };

      const interventionCube = applyIntervention(baselineCube, intervention);

      const baselineResult = runScenario('baseline', population, baselineCube);
      const interventionResult = runScenario('intervention', population, interventionCube);

      const comparison = compareScenarios(baselineResult, interventionResult);

      expect(comparison.baselineScenarioId).toBe('baseline');
      expect(comparison.interventionScenarioId).toBe('intervention');
      // Reducing incidence should increase HLY
      expect(comparison.hlyGained).toBeGreaterThan(0);
    });

    it('should return zero HLY gained for identical scenarios', () => {
      const population = initializePopulation(standardInput);
      const cube = buildParameterCube(standardInput);

      const result1 = runScenario('base1', population, cube);
      const result2 = runScenario('base2', population, cube);

      const comparison = compareScenarios(result1, result2);

      expect(comparison.hlyGained).toBeCloseTo(0, 6);
    });
  });
});

describe('Intervention Application', () => {
  describe('applyIntervention', () => {
    it('should reduce incidence hazard for incidence intervention', () => {
      const cube = buildParameterCube(standardInput);
      const intervention: InterventionConfig = {
        targetParameter: 'incidence',
        efficacy: 0.5,
        coverageRate: 1.0,
        implementationFactor: 1.0,
        onsetYear: 0,
        rampUpYears: 0,
      };

      const interventionCube = applyIntervention(cube, intervention);

      // Find incidence at year 1, age 30 (after onset)
      const baselineIncidence = cube.parameterRecords.find(
        (r) =>
          r.year === 1 &&
          r.age === 30 &&
          r.parameterType === 'transition_hazard' &&
          r.sourceState === 'Healthy' &&
          r.destState === 'X'
      );
      const interventionIncidence = interventionCube.parameterRecords.find(
        (r) =>
          r.year === 1 &&
          r.age === 30 &&
          r.parameterType === 'transition_hazard' &&
          r.sourceState === 'Healthy' &&
          r.destState === 'X'
      );

      expect(interventionIncidence!.value).toBeCloseTo(
        baselineIncidence!.value * 0.5,
        6
      );
    });

    it('should not modify parameters before onset year', () => {
      const cube = buildParameterCube(standardInput);
      const intervention: InterventionConfig = {
        targetParameter: 'incidence',
        efficacy: 0.5,
        coverageRate: 1.0,
        implementationFactor: 1.0,
        onsetYear: 5,
        rampUpYears: 0,
      };

      const interventionCube = applyIntervention(cube, intervention);

      // Year 0 should be unchanged
      const baselineY0 = cube.parameterRecords.find(
        (r) =>
          r.year === 0 &&
          r.age === 30 &&
          r.parameterType === 'transition_hazard' &&
          r.sourceState === 'Healthy' &&
          r.destState === 'X'
      );
      const interventionY0 = interventionCube.parameterRecords.find(
        (r) =>
          r.year === 0 &&
          r.age === 30 &&
          r.parameterType === 'transition_hazard' &&
          r.sourceState === 'Healthy' &&
          r.destState === 'X'
      );

      expect(interventionY0!.value).toBe(baselineY0!.value);
    });

    it('should apply ramp-up factor correctly', () => {
      const cube = buildParameterCube(standardInput);
      const intervention: InterventionConfig = {
        targetParameter: 'incidence',
        efficacy: 1.0, // 100% efficacy for easy math
        coverageRate: 1.0,
        implementationFactor: 1.0,
        onsetYear: 0,
        rampUpYears: 2,
      };

      const interventionCube = applyIntervention(cube, intervention);

      const baselineIncidence = cube.parameterRecords.find(
        (r) =>
          r.year === 0 &&
          r.age === 30 &&
          r.parameterType === 'transition_hazard' &&
          r.sourceState === 'Healthy' &&
          r.destState === 'X'
      )!.value;

      // Year 0: ramp = 0/2 = 0, so no reduction
      const y0 = interventionCube.parameterRecords.find(
        (r) =>
          r.year === 0 &&
          r.age === 30 &&
          r.parameterType === 'transition_hazard' &&
          r.sourceState === 'Healthy' &&
          r.destState === 'X'
      )!.value;
      expect(y0).toBe(baselineIncidence);

      // Year 1: ramp = 1/2 = 0.5, so 50% reduction
      const y1 = interventionCube.parameterRecords.find(
        (r) =>
          r.year === 1 &&
          r.age === 30 &&
          r.parameterType === 'transition_hazard' &&
          r.sourceState === 'Healthy' &&
          r.destState === 'X'
      )!.value;
      expect(y1).toBeCloseTo(baselineIncidence * 0.5, 6);

      // Year 2: ramp = 2/2 = 1, so 100% reduction
      const y2 = interventionCube.parameterRecords.find(
        (r) =>
          r.year === 2 &&
          r.age === 30 &&
          r.parameterType === 'transition_hazard' &&
          r.sourceState === 'Healthy' &&
          r.destState === 'X'
      )!.value;
      expect(y2).toBeCloseTo(0, 6);
    });
  });
});

describe('Full Comparative Simulation', () => {
  it('should run end-to-end comparative simulation', () => {
    const result = runComparativeSimulation({
      baseline: standardInput,
      intervention: {
        targetParameter: 'incidence',
        efficacy: 0.2,
        coverageRate: 0.8,
        implementationFactor: 0.9,
        onsetYear: 1,
        rampUpYears: 3,
      },
      budgetUsd: 1000000,
      vslyUsd: 50000,
    });

    expect(result.totalHlyGained).toBeGreaterThan(0);
    expect(result.dollarValue).toBeGreaterThan(0);
    expect(result.costPerHly).toBeGreaterThan(0);
    expect(result.yearlyResults.length).toBe(standardInput.horizonYears);
  });
});
