/**
 * Impact calculator service implementing simplified HLY calculation.
 *
 * Implements the HLY formula:
 * 1. Population-level effect: adjusted_effect = efficacy * coverage_rate * implementation_factor
 * 2. Cases prevented per year: cases_prevented = target_population * baseline_prevalence * adjusted_effect
 * 3. HLY per case: utility_gain = 1 - disability_weight; hly_per_case = average_years_with_disease * utility_gain
 * 4. Total HLY: sum of yearly HLY over horizon with ramp-up
 * 5. Dollar value: dollar_value = total_hly * vsly; cost_per_hly = budget / total_hly
 */

export interface ImpactCalculationInput {
  // Population parameters
  targetPopulation: number;
  baselinePrevalence: number;

  // Disease parameters
  disabilityWeight: number;
  averageYearsWithDisease: number;

  // Intervention parameters
  efficacy: number;
  coverageRate: number;
  implementationFactor: number;

  // Economic parameters
  budgetUsd: number;
  vslyUsd: number;

  // Time parameters
  horizonYears?: number;
  rampUpYears?: number;
}

export interface YearlyResult {
  year: number;
  rampUpFactor: number;
  casesPrevented: number;
  hlyGained: number;
  cumulativeHly: number;
}

export interface ImpactCalculationResult {
  // Input parameters (for transparency)
  targetPopulation: number;
  baselinePrevalence: number;
  disabilityWeight: number;
  efficacy: number;
  coverageRate: number;
  implementationFactor: number;
  adjustedEffect: number;
  utilityGain: number;
  vslyUsd: number;
  horizonYears: number;

  // Core results
  casesPreventedPerYear: number;
  totalHlyGained: number;
  dollarValue: number;
  costPerHly: number;

  // Yearly breakdown
  yearlyResults: YearlyResult[];
}

export type CostEffectivenessVerdict =
  | 'highly_cost_effective'
  | 'cost_effective'
  | 'moderately_cost_effective'
  | 'not_cost_effective';

/**
 * Get the ramp-up factor for a given year.
 * Year 0: 0% effect (implementation)
 * Year 1: 33% effect
 * Year 2: 67% effect
 * Year 3+: 100% effect
 */
function getRampUpFactor(year: number, rampUpYears: number = 3): number {
  if (year === 0) {
    return 0.0;
  } else if (year < rampUpYears) {
    return year / rampUpYears;
  } else {
    return 1.0;
  }
}

/**
 * Calculate the impact of a health intervention.
 */
export function calculateImpact(input: ImpactCalculationInput): ImpactCalculationResult {
  const horizonYears = input.horizonYears ?? 100;
  const rampUpYears = input.rampUpYears ?? 3;

  // Step 1: Calculate adjusted effect (population-level)
  const adjustedEffect =
    input.efficacy * input.coverageRate * input.implementationFactor;

  // Step 2: Calculate cases prevented per year (at full effect)
  const casesPreventedPerYear =
    input.targetPopulation * input.baselinePrevalence * adjustedEffect;

  // Step 3: Calculate utility gain (HLY per case prevented)
  const utilityGain = 1.0 - input.disabilityWeight;
  const hlyPerCase = input.averageYearsWithDisease * utilityGain;

  // Step 4: Calculate total HLY over horizon with ramp-up
  const yearlyResults: YearlyResult[] = [];
  let cumulativeHly = 0.0;

  for (let year = 0; year < horizonYears; year++) {
    const rampUpFactor = getRampUpFactor(year, rampUpYears);

    // Cases prevented this year (adjusted for ramp-up)
    const casesThisYear = casesPreventedPerYear * rampUpFactor;

    // HLY gained this year
    const hlyThisYear = casesThisYear * hlyPerCase;

    // Update cumulative
    cumulativeHly += hlyThisYear;

    yearlyResults.push({
      year,
      rampUpFactor,
      casesPrevented: casesThisYear,
      hlyGained: hlyThisYear,
      cumulativeHly,
    });
  }

  const totalHlyGained = cumulativeHly;

  // Step 5: Calculate dollar value
  const dollarValue = totalHlyGained * input.vslyUsd;

  // Calculate cost per HLY (avoid division by zero)
  const costPerHly =
    totalHlyGained > 0 ? input.budgetUsd / totalHlyGained : Infinity;

  return {
    targetPopulation: input.targetPopulation,
    baselinePrevalence: input.baselinePrevalence,
    disabilityWeight: input.disabilityWeight,
    efficacy: input.efficacy,
    coverageRate: input.coverageRate,
    implementationFactor: input.implementationFactor,
    adjustedEffect,
    utilityGain,
    vslyUsd: input.vslyUsd,
    horizonYears,
    casesPreventedPerYear,
    totalHlyGained,
    dollarValue,
    costPerHly,
    yearlyResults,
  };
}

/**
 * Get a verdict on cost-effectiveness based on cost per HLY.
 *
 * Based on WHO recommendations:
 * - < 1x GDP per capita: Highly cost-effective
 * - 1-3x GDP per capita: Cost-effective
 * - > 3x GDP per capita: Not cost-effective
 *
 * Using approximate thresholds:
 * - < $100: Highly cost-effective
 * - $100-500: Cost-effective
 * - $500-1000: Moderately cost-effective
 * - > $1000: Not cost-effective
 */
export function getCostEffectivenessVerdict(
  costPerHly: number
): CostEffectivenessVerdict {
  if (costPerHly < 100) {
    return 'highly_cost_effective';
  } else if (costPerHly < 500) {
    return 'cost_effective';
  } else if (costPerHly < 1000) {
    return 'moderately_cost_effective';
  } else {
    return 'not_cost_effective';
  }
}

/**
 * Format verdict for display.
 */
export function formatVerdict(verdict: CostEffectivenessVerdict): string {
  const verdicts: Record<CostEffectivenessVerdict, string> = {
    highly_cost_effective: 'Highly Cost-Effective',
    cost_effective: 'Cost-Effective',
    moderately_cost_effective: 'Moderately Cost-Effective',
    not_cost_effective: 'Not Cost-Effective',
  };
  return verdicts[verdict];
}
