/**
 * Life Table Engine - Annual Simulation Loop
 *
 * Runs complete multi-year simulations by iterating the cell solver
 * across all ages and years, handling ageing and births.
 */

import {
  buildTransitionMatrixOneDisease,
  probabilityToHazard,
  calculateDiseaseUtility,
  calculateExcessMortality,
} from './math';
import { solveCellWithMetadata } from './solver';
import type {
  ParameterCube,
  ParameterRecord,
  CellParametersOneDisease,
  PopulationState,
  CellResult,
  ScenarioResult,
  ImpactComparison,
  SimulationInput,
} from './types';
import {
  getAgeDistribution,
  getMortalityRate,
  getBirthRate,
} from '../life-table-data';

// ============================================================================
// Constants
// ============================================================================

/**
 * Terminal age mortality hazard.
 * Per documentation: "age 99 mortality is fixed at 1 per person-year,
 * so effectively there are no survivors beyond age 100."
 * Using a high hazard (10.0) ensures near-complete mortality at terminal age.
 */
export const TERMINAL_AGE = 99;
export const TERMINAL_MORTALITY_HAZARD = 10.0; // Gives p ≈ 0.99995 annual mortality

// ============================================================================
// Parameter Cube Lookup
// ============================================================================

/**
 * Extract cell parameters from the parameter cube for a given year and age.
 *
 * When sex dimension is enabled, prioritizes sex-specific records over
 * sex-neutral (null) records.
 */
export function getCellParametersFromCube(
  cube: ParameterCube,
  year: number,
  age: number,
  sex?: string
): CellParametersOneDisease {
  const records = cube.parameterRecords;

  // Helper to find a parameter value with proper sex filtering
  const findParam = (
    parameterType: string,
    sourceState?: string,
    destState?: string,
    state?: string
  ): number | undefined => {
    // Filter matching records
    const matchingRecords = records.filter(
      (r) =>
        r.year === year &&
        r.age === age &&
        r.parameterType === parameterType &&
        (sourceState === undefined || r.sourceState === sourceState) &&
        (destState === undefined || r.destState === destState) &&
        (state === undefined || r.state === state)
    );

    // When sex is specified, prefer sex-specific record, fall back to null
    if (sex !== undefined && cube.sexDimensionEnabled) {
      const sexSpecific = matchingRecords.find((r) => r.sex === sex);
      if (sexSpecific) return sexSpecific.value;
    }

    // Fall back to sex-neutral or any matching record
    const sexNeutral = matchingRecords.find((r) => r.sex === null || r.sex === undefined);
    if (sexNeutral) return sexNeutral.value;

    // If sex filtering is not strict, return first match
    return matchingRecords[0]?.value;
  };

  // Extract parameters
  const incidenceHX =
    findParam('transition_hazard', 'Healthy', 'X') ?? 0;
  const remissionXH =
    findParam('transition_hazard', 'X', 'Healthy') ?? 0;
  const mortalityH = findParam('mortality_hazard', undefined, undefined, 'Healthy') ?? 0;
  const mortalityX = findParam('mortality_hazard', undefined, undefined, 'X') ?? 0;
  const utilityH = findParam('utility_weight', undefined, undefined, 'Healthy') ?? 1.0;
  const utilityX = findParam('utility_weight', undefined, undefined, 'X') ?? 1.0;

  return {
    incidenceHX,
    remissionXH,
    mortalityH,
    mortalityX,
    utilityH,
    utilityX,
  };
}

// ============================================================================
// Parameter Cube Validation
// ============================================================================

/**
 * Result of parameter cube validation
 */
export interface ParameterCubeValidation {
  isValid: boolean;
  errors: string[];
  missingCells: Array<{ year: number; age: number; parameterType: string; state?: string }>;
}

/**
 * Validate that a parameter cube is complete with no missing cells.
 *
 * Per documentation: "Validated for completeness before execution" -
 * the cube must have all required (year, age, parameterType) combinations.
 *
 * @param cube - Parameter cube to validate
 * @returns Validation result with errors and missing cells
 */
export function validateParameterCubeCompleteness(
  cube: ParameterCube
): ParameterCubeValidation {
  const errors: string[] = [];
  const missingCells: Array<{ year: number; age: number; parameterType: string; state?: string }> = [];

  const { horizonYears, maxAge, livingStates, parameterRecords } = cube;

  // Build a set of existing records for fast lookup
  const recordSet = new Set<string>();
  for (const record of parameterRecords) {
    const key = buildRecordKey(record);
    recordSet.add(key);
  }

  // Check for required parameters at each (year, age) cell
  for (let year = 0; year < horizonYears; year++) {
    for (let age = 0; age <= maxAge; age++) {
      // Check transition hazards between all living state pairs
      for (const sourceState of livingStates) {
        for (const destState of livingStates) {
          if (sourceState === destState) continue;

          const key = `${year}:${age}:transition_hazard:${sourceState}:${destState}`;
          if (!recordSet.has(key)) {
            missingCells.push({
              year,
              age,
              parameterType: 'transition_hazard',
              state: `${sourceState}->${destState}`,
            });
          }
        }
      }

      // Check mortality hazards for each living state
      for (const state of livingStates) {
        const key = `${year}:${age}:mortality_hazard:${state}`;
        if (!recordSet.has(key)) {
          missingCells.push({
            year,
            age,
            parameterType: 'mortality_hazard',
            state,
          });
        }
      }

      // Check utility weights for each living state
      for (const state of livingStates) {
        const key = `${year}:${age}:utility_weight:${state}`;
        if (!recordSet.has(key)) {
          missingCells.push({
            year,
            age,
            parameterType: 'utility_weight',
            state,
          });
        }
      }
    }
  }

  // Compile errors
  if (missingCells.length > 0) {
    const sampleMissing = missingCells.slice(0, 5);
    errors.push(
      `Parameter cube is incomplete: ${missingCells.length} missing cells. ` +
        `Examples: ${sampleMissing.map((c) => `(year=${c.year}, age=${c.age}, ${c.parameterType}, ${c.state})`).join(', ')}`
    );
  }

  // Validate basic structure
  if (!cube.scenarioId || cube.scenarioId.trim() === '') {
    errors.push('scenarioId is required');
  }
  if (horizonYears < 1) {
    errors.push(`horizonYears must be >= 1, got ${horizonYears}`);
  }
  if (maxAge < 0) {
    errors.push(`maxAge must be >= 0, got ${maxAge}`);
  }
  if (livingStates.length < 2) {
    errors.push(`livingStates must have at least 2 states, got ${livingStates.length}`);
  }

  return {
    isValid: errors.length === 0,
    errors,
    missingCells,
  };
}

/**
 * Build a unique key for a parameter record for fast lookup.
 */
function buildRecordKey(record: ParameterRecord): string {
  const { year, age, parameterType, sourceState, destState, state } = record;

  if (parameterType === 'transition_hazard') {
    return `${year}:${age}:${parameterType}:${sourceState}:${destState}`;
  } else if (parameterType === 'mortality_hazard' || parameterType === 'utility_weight') {
    return `${year}:${age}:${parameterType}:${state}`;
  } else {
    return `${year}:${age}:${parameterType}`;
  }
}

// ============================================================================
// Population Initialization
// ============================================================================

/**
 * Initialize population states from input parameters.
 *
 * Distributes the target population across ages using country-specific
 * age distribution, then splits into healthy/diseased based on prevalence.
 *
 * @param input - Simulation input with population parameters
 * @returns Array of population states by age (0-99)
 */
export function initializePopulation(input: SimulationInput): PopulationState[] {
  const { country, targetPopulation, prevalence, ageMin, ageMax } = input;

  // Get country-specific age distribution
  const ageDistribution = getAgeDistribution(country);
  const population: PopulationState[] = [];

  for (let age = 0; age < 100; age++) {
    const popAtAge = targetPopulation * ageDistribution[age];

    // Apply prevalence only within target age range
    const isInTargetRange = age >= ageMin && age <= ageMax;
    const effectivePrevalence = isInTargetRange ? prevalence : 0;

    population.push({
      living: [
        popAtAge * (1 - effectivePrevalence), // Healthy
        popAtAge * effectivePrevalence, // Diseased
      ],
    });
  }

  return population;
}

// ============================================================================
// Parameter Cube Construction
// ============================================================================

/**
 * Build a parameter cube from simulation input.
 *
 * Converts input parameters (which may be probabilities) to hazard rates
 * and creates the full cube structure.
 */
export function buildParameterCube(input: SimulationInput): ParameterCube {
  const {
    scenarioId,
    country,
    incidenceRate,
    remissionRate,
    mortalityRelativeRisk,
    disabilityWeight,
    horizonYears,
    sex = 'combined',
  } = input;

  const records: ParameterRecord[] = [];

  // Convert probabilities to hazards
  const incidenceHazard = probabilityToHazard(Math.min(incidenceRate, 0.9999));
  const remissionHazard = probabilityToHazard(Math.min(remissionRate, 0.9999));
  const utilityX = calculateDiseaseUtility(disabilityWeight);

  // Build records for each year and age
  for (let year = 0; year < horizonYears; year++) {
    for (let age = 0; age < 100; age++) {
      // Get background mortality for this age
      // Per documentation: terminal age (99) mortality is forced high to ensure
      // no survivors beyond age 100
      let mortalityH: number;
      let mortalityX: number;

      if (age === TERMINAL_AGE) {
        // Terminal age: force high mortality for both states
        mortalityH = TERMINAL_MORTALITY_HAZARD;
        mortalityX = TERMINAL_MORTALITY_HAZARD;
      } else {
        const mortalityProb = getMortalityRate(country, age, sex);
        mortalityH = probabilityToHazard(Math.min(mortalityProb, 0.9999));
        mortalityX = calculateExcessMortality(mortalityH, mortalityRelativeRisk);
      }

      // Transition hazards
      records.push({
        year,
        age,
        parameterType: 'transition_hazard',
        sourceState: 'Healthy',
        destState: 'X',
        value: incidenceHazard,
      });

      records.push({
        year,
        age,
        parameterType: 'transition_hazard',
        sourceState: 'X',
        destState: 'Healthy',
        value: remissionHazard,
      });

      // Mortality hazards
      records.push({
        year,
        age,
        parameterType: 'mortality_hazard',
        state: 'Healthy',
        value: mortalityH,
      });

      records.push({
        year,
        age,
        parameterType: 'mortality_hazard',
        state: 'X',
        value: mortalityX,
      });

      // Utility weights
      records.push({
        year,
        age,
        parameterType: 'utility_weight',
        state: 'Healthy',
        value: 1.0,
      });

      records.push({
        year,
        age,
        parameterType: 'utility_weight',
        state: 'X',
        value: utilityX,
      });
    }
  }

  return {
    scenarioId,
    horizonYears,
    maxAge: 99,
    sexDimensionEnabled: false,
    livingStates: ['Healthy', 'X'],
    parameterRecords: records,
  };
}

// ============================================================================
// Main Simulation Loop
// ============================================================================

/**
 * Run a complete scenario simulation over all years and ages.
 *
 * Algorithm:
 * 1. Initialize population by age
 * 2. For each year:
 *    a. For each age, solve the cell (propagate state, compute HLY)
 *    b. Age the population (age a survivors → age a+1)
 *    c. Add births at age 0
 *
 * @param scenarioId - Identifier for this scenario
 * @param initialPopulation - Population states by age at year 0
 * @param parameterCube - Complete parameter cube
 * @param birthsByYear - Number of births entering each year (optional)
 * @param discountRate - Annual discount rate (default: 0)
 * @returns Complete scenario results
 */
export function runScenario(
  scenarioId: string,
  initialPopulation: PopulationState[],
  parameterCube: ParameterCube,
  birthsByYear?: number[],
  discountRate: number = 0
): ScenarioResult {
  const NUM_YEARS = parameterCube.horizonYears;
  const NUM_AGES = parameterCube.maxAge + 1;
  const nStates = parameterCube.livingStates.length;

  // Population grid: [year][age]
  const population: PopulationState[][] = Array(NUM_YEARS + 1)
    .fill(null)
    .map(() =>
      Array(NUM_AGES)
        .fill(null)
        .map(() => ({ living: Array(nStates).fill(0) }))
    );

  // Initialize year 0
  for (let age = 0; age < Math.min(NUM_AGES, initialPopulation.length); age++) {
    population[0][age] = { living: [...initialPopulation[age].living] };
  }

  const results: CellResult[] = [];
  let totalHLY = 0;
  let totalHLYDiscounted = 0;
  let totalDeaths = 0;
  const hlyByYear: number[] = [];
  const hlyByAge: number[] = Array(NUM_AGES).fill(0);

  // Main simulation loop
  for (let year = 0; year < NUM_YEARS; year++) {
    const endStateThisYear: PopulationState[] = [];
    let yearHLY = 0;
    const discountFactor = Math.pow(1 + discountRate, -year);

    for (let age = 0; age < NUM_AGES; age++) {
      const y0 = population[year][age].living;

      // Get cell parameters
      const params = getCellParametersFromCube(parameterCube, year, age);

      // Build transition matrix
      const A = buildTransitionMatrixOneDisease(params);

      // Utilities
      const utilities = [params.utilityH, params.utilityX];

      // Solve cell
      const cell = solveCellWithMetadata(year, age, y0, A, utilities);

      results.push(cell);
      totalHLY += cell.utilityAdjustedPersonTime;
      totalHLYDiscounted += cell.utilityAdjustedPersonTime * discountFactor;
      totalDeaths += cell.deathsDuringInterval;
      yearHLY += cell.utilityAdjustedPersonTime;
      hlyByAge[age] += cell.utilityAdjustedPersonTime;

      endStateThisYear[age] = { living: [...cell.endState] };
    }

    hlyByYear.push(yearHLY);

    // Ageing and births for next year
    if (year < NUM_YEARS - 1) {
      // Births enter age 0 (all healthy)
      const births = birthsByYear?.[year + 1] ?? 0;
      population[year + 1][0] = {
        living: [births, 0], // All newborns healthy
      };

      // Age a survivors become age a+1
      for (let age = 0; age < NUM_AGES - 1; age++) {
        population[year + 1][age + 1] = { living: [...endStateThisYear[age].living] };
      }

      // Terminal age: no survivors beyond age 99
      // (already handled by the loop bounds)
    }
  }

  return {
    scenarioId,
    totalHLY,
    totalHLYDiscounted,
    cells: results,
    hlyByYear,
    hlyByAge,
    totalDeaths,
  };
}

// ============================================================================
// Scenario Comparison
// ============================================================================

/**
 * Compare baseline and intervention scenarios to calculate impact.
 *
 * @param baseResult - Baseline scenario results
 * @param interventionResult - Intervention scenario results
 * @returns Impact comparison with HLY gained, deaths averted, etc.
 */
export function compareScenarios(
  baseResult: ScenarioResult,
  interventionResult: ScenarioResult
): ImpactComparison {
  const hlyGained = interventionResult.totalHLY - baseResult.totalHLY;
  const hlyGainedDiscounted =
    interventionResult.totalHLYDiscounted - baseResult.totalHLYDiscounted;
  const deathsAverted = baseResult.totalDeaths - interventionResult.totalDeaths;

  // Calculate per-year and per-age differences
  const hlyGainedByYear = interventionResult.hlyByYear.map(
    (v, i) => v - (baseResult.hlyByYear[i] ?? 0)
  );
  const hlyGainedByAge = interventionResult.hlyByAge.map(
    (v, i) => v - (baseResult.hlyByAge[i] ?? 0)
  );

  return {
    baselineScenarioId: baseResult.scenarioId,
    interventionScenarioId: interventionResult.scenarioId,
    hlyGained,
    hlyGainedDiscounted,
    qalyGained: hlyGained, // Under enforced assumptions
    dalysAverted: hlyGained, // Under enforced assumptions
    deathsAverted,
    hlyGainedByYear,
    hlyGainedByAge,
  };
}

// ============================================================================
// High-Level Simulation Interface
// ============================================================================

/**
 * Run a complete simulation from high-level input.
 *
 * This is the main entry point for running a single scenario.
 */
export function runSimulationFromInput(
  input: SimulationInput,
  includeBirths: boolean = false
): ScenarioResult {
  // Initialize population
  const initialPopulation = initializePopulation(input);

  // Build parameter cube
  const parameterCube = buildParameterCube(input);

  // Get births if needed
  let birthsByYear: number[] | undefined;
  if (includeBirths) {
    const birthRate = getBirthRate(input.country) / 1000;
    const totalPop = input.targetPopulation;
    const annualBirths = totalPop * birthRate;
    birthsByYear = Array(input.horizonYears).fill(annualBirths);
  }

  // Run simulation
  return runScenario(
    input.scenarioId,
    initialPopulation,
    parameterCube,
    birthsByYear,
    input.discountRate
  );
}
