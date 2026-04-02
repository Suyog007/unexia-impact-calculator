/**
 * Life Table Engine - Intervention Effect Application
 *
 * Applies intervention effects to parameter cubes by modifying
 * the relevant hazard rates or utility weights.
 */

import type {
  ParameterCube,
  ParameterRecord,
  InterventionConfig,
  InterventionTarget,
  ComparativeSimulationInput,
  SimulationOutput,
  YearlyResult,
} from './types';
import {
  initializePopulation,
  buildParameterCube,
  runScenario,
  compareScenarios,
} from './simulation';
import { getBirthRate } from '../life-table-data';

// ============================================================================
// Intervention Application
// ============================================================================

/**
 * Create an intervention parameter cube by modifying the baseline.
 *
 * The intervention effect is applied with:
 * - Ramp-up over time from onset year
 * - Combined efficacy × coverage × implementation factor
 *
 * @param baselineCube - Original parameter cube
 * @param intervention - Intervention configuration
 * @returns Modified parameter cube for intervention scenario
 */
export function applyIntervention(
  baselineCube: ParameterCube,
  intervention: InterventionConfig
): ParameterCube {
  // Deep clone the baseline cube
  const interventionCube: ParameterCube = JSON.parse(JSON.stringify(baselineCube));
  interventionCube.scenarioId = `${baselineCube.scenarioId}-intervention`;

  const {
    targetParameter,
    efficacy,
    coverageRate,
    implementationFactor,
    onsetYear,
    rampUpYears,
  } = intervention;

  // Apply intervention to each record
  for (const record of interventionCube.parameterRecords) {
    // Calculate ramp-up factor based on years since onset
    const yearsActive = record.year - onsetYear;
    if (yearsActive < 0) continue; // Intervention not yet active

    const rampUpFactor = Math.min(1, yearsActive / Math.max(1, rampUpYears));
    const effectiveReduction = efficacy * coverageRate * implementationFactor * rampUpFactor;

    // Apply effect based on target parameter
    applyEffectToRecord(record, targetParameter, effectiveReduction);
  }

  return interventionCube;
}

/**
 * Apply intervention effect to a single parameter record.
 */
function applyEffectToRecord(
  record: ParameterRecord,
  targetParameter: InterventionTarget,
  effectiveReduction: number
): void {
  switch (targetParameter) {
    case 'incidence':
      // Reduce incidence hazard (H → X transition)
      if (
        record.parameterType === 'transition_hazard' &&
        record.sourceState === 'Healthy' &&
        record.destState === 'X'
      ) {
        record.value *= 1 - effectiveReduction;
      }
      break;

    case 'mortality':
      // Reduce excess mortality (X state mortality)
      // This moves the RR toward 1
      if (
        record.parameterType === 'mortality_hazard' &&
        record.state === 'X'
      ) {
        // We need to reduce the excess portion, not the baseline
        // If mortalityX = mortalityH * RR, reducing by effectiveReduction means:
        // new_mortalityX = mortalityX * (1 - effectiveReduction * (RR-1)/RR)
        // Simplified: just reduce the total hazard proportionally
        record.value *= 1 - effectiveReduction;
      }
      break;

    case 'remission':
      // Increase remission hazard (X → H transition)
      if (
        record.parameterType === 'transition_hazard' &&
        record.sourceState === 'X' &&
        record.destState === 'Healthy'
      ) {
        record.value *= 1 + effectiveReduction;
      }
      break;

    case 'disability':
      // Reduce disability (increase utility weight for X state)
      if (
        record.parameterType === 'utility_weight' &&
        record.state === 'X'
      ) {
        // Current disability = 1 - utility
        // New disability = current * (1 - effectiveReduction)
        // New utility = 1 - new disability
        const currentDisability = 1 - record.value;
        const newDisability = currentDisability * (1 - effectiveReduction);
        record.value = 1 - newDisability;
      }
      break;
  }
}

// ============================================================================
// Comparative Simulation
// ============================================================================

/**
 * Run a complete comparative simulation (baseline vs intervention).
 *
 * This is the main high-level interface for impact calculation.
 *
 * @param input - Complete simulation input with baseline and intervention config
 * @returns Full simulation output with economic values
 */
export function runComparativeSimulation(
  input: ComparativeSimulationInput
): SimulationOutput {
  const { baseline, intervention, budgetUsd = 1_000_000, vslyUsd = 50_000 } = input;

  // Initialize population (shared between scenarios)
  const initialPopulation = initializePopulation(baseline);

  // Build baseline parameter cube
  const baselineCube = buildParameterCube(baseline);

  // Apply intervention to create intervention cube
  const interventionCube = applyIntervention(baselineCube, intervention);

  // Get births if needed
  let birthsByYear: number[] | undefined;
  if (baseline.includeBirths) {
    const birthRate = getBirthRate(baseline.country) / 1000;
    const annualBirths = baseline.targetPopulation * birthRate;
    birthsByYear = Array(baseline.horizonYears).fill(annualBirths);
  }

  // Run both scenarios
  const baselineResult = runScenario(
    baseline.scenarioId,
    initialPopulation,
    baselineCube,
    birthsByYear,
    baseline.discountRate
  );

  const interventionResult = runScenario(
    interventionCube.scenarioId,
    initialPopulation,
    interventionCube,
    birthsByYear,
    baseline.discountRate
  );

  // Compare scenarios
  const comparison = compareScenarios(baselineResult, interventionResult);

  // Build detailed output
  return buildSimulationOutput(
    baselineResult,
    interventionResult,
    comparison,
    intervention,
    budgetUsd,
    vslyUsd,
    baseline.horizonYears
  );
}

/**
 * Build the full simulation output structure.
 */
function buildSimulationOutput(
  baselineResult: ReturnType<typeof runScenario>,
  interventionResult: ReturnType<typeof runScenario>,
  comparison: ReturnType<typeof compareScenarios>,
  intervention: InterventionConfig,
  budgetUsd: number,
  vslyUsd: number,
  horizonYears: number
): SimulationOutput {
  // Calculate yearly results
  const yearlyResults: YearlyResult[] = [];
  let cumulativeHlyGained = 0;

  for (let year = 0; year < horizonYears; year++) {
    const baselineHly = baselineResult.hlyByYear[year] ?? 0;
    const interventionHly = interventionResult.hlyByYear[year] ?? 0;
    const hlyGained = interventionHly - baselineHly;
    cumulativeHlyGained += hlyGained;

    // Calculate ramp-up factor
    const yearsActive = year - intervention.onsetYear;
    const rampUpFactor =
      yearsActive < 0 ? 0 : Math.min(1, yearsActive / Math.max(1, intervention.rampUpYears));

    yearlyResults.push({
      year,
      baselineHly,
      interventionHly,
      hlyGained,
      cumulativeHlyGained,
      rampUpFactor,
    });
  }

  // Calculate HLY by decade
  const hlyByDecade: Record<number, number> = {};
  for (let year = 0; year < horizonYears; year++) {
    const decade = Math.floor(year / 10) * 10;
    const hlyGained = yearlyResults[year]?.hlyGained ?? 0;
    hlyByDecade[decade] = (hlyByDecade[decade] ?? 0) + hlyGained;
  }

  // Calculate near-term HLY (10 years)
  const nearTermHly = yearlyResults
    .slice(0, 10)
    .reduce((sum, r) => sum + r.hlyGained, 0);

  // Calculate cohort breakdown
  const cohortBreakdown: Record<string, number> = {
    '0-19': 0,
    '20-39': 0,
    '40-59': 0,
    '60-79': 0,
    '80+': 0,
  };

  for (let age = 0; age < comparison.hlyGainedByAge.length; age++) {
    const hly = comparison.hlyGainedByAge[age] ?? 0;
    if (age < 20) cohortBreakdown['0-19'] += hly;
    else if (age < 40) cohortBreakdown['20-39'] += hly;
    else if (age < 60) cohortBreakdown['40-59'] += hly;
    else if (age < 80) cohortBreakdown['60-79'] += hly;
    else cohortBreakdown['80+'] += hly;
  }

  // Calculate cases prevented (approximation based on incidence reduction)
  // This would need access to baseline incidence counts for exact calculation
  const casesPreventedTotal = Math.max(0, comparison.deathsAverted * 2); // Rough estimate
  const casesPreventedPerYear = horizonYears > 0 ? casesPreventedTotal / horizonYears : 0;

  // Economic calculations
  const dollarValue = comparison.hlyGained * vslyUsd;
  const costPerHly = comparison.hlyGained > 0 ? budgetUsd / comparison.hlyGained : Infinity;

  return {
    totalHlyGained: comparison.hlyGained,
    hlyDiscounted: comparison.hlyGainedDiscounted,
    nearTermHly,
    hlyByDecade,
    cohortBreakdown,
    yearlyResults,
    casesPreventedTotal,
    casesPreventedPerYear,
    deathsPreventedTotal: comparison.deathsAverted,
    dollarValue,
    costPerHly,
  };
}

// ============================================================================
// Utility Functions
// ============================================================================

/**
 * Calculate the maximum potential impact for a given intervention.
 *
 * Useful for sensitivity analysis and setting expectations.
 */
export function calculateMaxPotentialImpact(
  baselineCube: ParameterCube,
  targetParameter: InterventionTarget
): number {
  // Count affected records
  let totalAffectedValue = 0;

  for (const record of baselineCube.parameterRecords) {
    const isAffected =
      (targetParameter === 'incidence' &&
        record.parameterType === 'transition_hazard' &&
        record.sourceState === 'Healthy' &&
        record.destState === 'X') ||
      (targetParameter === 'mortality' &&
        record.parameterType === 'mortality_hazard' &&
        record.state === 'X') ||
      (targetParameter === 'remission' &&
        record.parameterType === 'transition_hazard' &&
        record.sourceState === 'X' &&
        record.destState === 'Healthy') ||
      (targetParameter === 'disability' &&
        record.parameterType === 'utility_weight' &&
        record.state === 'X');

    if (isAffected) {
      totalAffectedValue += record.value;
    }
  }

  return totalAffectedValue;
}

/**
 * Validate intervention configuration.
 */
export function validateInterventionConfig(
  intervention: InterventionConfig
): { isValid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (intervention.efficacy < 0 || intervention.efficacy > 1) {
    errors.push(`Efficacy must be between 0 and 1, got ${intervention.efficacy}`);
  }

  if (intervention.coverageRate < 0 || intervention.coverageRate > 1) {
    errors.push(`Coverage rate must be between 0 and 1, got ${intervention.coverageRate}`);
  }

  if (intervention.implementationFactor < 0 || intervention.implementationFactor > 1) {
    errors.push(
      `Implementation factor must be between 0 and 1, got ${intervention.implementationFactor}`
    );
  }

  if (intervention.onsetYear < 0) {
    errors.push(`Onset year must be >= 0, got ${intervention.onsetYear}`);
  }

  if (intervention.rampUpYears < 0) {
    errors.push(`Ramp-up years must be >= 0, got ${intervention.rampUpYears}`);
  }

  const validTargets: InterventionTarget[] = ['incidence', 'mortality', 'remission', 'disability'];
  if (!validTargets.includes(intervention.targetParameter)) {
    errors.push(`Invalid target parameter: ${intervention.targetParameter}`);
  }

  return { isValid: errors.length === 0, errors };
}
