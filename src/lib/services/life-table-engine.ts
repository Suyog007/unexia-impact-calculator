/**
 * Life Table Calculation Engine
 *
 * Multi-state cohort simulation model that tracks population through
 * healthy, diseased, and dead states over time, calculating HLY impact.
 *
 * Based on the standard epidemiological multi-state life table model:
 * - Healthy (H) → Diseased (X) via incidence hazard (i)
 * - Diseased (X) → Healthy (H) via remission hazard (r)
 * - Healthy (H) → Dead (D) via background mortality (μH)
 * - Diseased (X) → Dead (D) via excess mortality (μH * RR)
 */

import {
  getLifeTableEntries,
  getMortalityRate,
  getAgeDistribution,
  getBirthRate,
  type Sex,
} from './life-table-data';

// ============================================================================
// Types
// ============================================================================

export interface Cohort {
  age: number;
  healthy: number; // Number in healthy state
  diseased: number; // Number in diseased state
}

export interface SimulationState {
  year: number;
  cohorts: Cohort[];
  totalHealthy: number;
  totalDiseased: number;
  totalDead: number;
  hlyThisYear: number;
  cumulativeHly: number;
  newIncidentCases: number;
  newRemissions: number;
  newDeaths: number;
}

export interface LifeTableParams {
  incidenceRate: number; // i - annual probability of becoming diseased
  remissionRate: number; // r - annual probability of recovery
  mortalityRelativeRisk: number; // RR - excess mortality multiplier
  disabilityWeight: number; // d - disability weight (0-1)
  country: string; // ISO country code
  sex?: Sex; // male, female, or combined
}

export interface InterventionParams {
  efficacy: number; // Reduction in target parameter (0-1)
  coverageRate: number; // Proportion of population covered
  implementationFactor: number; // Real-world effectiveness factor
  targetParameter: 'incidence' | 'mortality' | 'remission' | 'disability';
  onsetYear: number; // Year intervention starts having effect
  rampUpYears: number; // Years to reach full effect
}

export interface ImpactResult {
  totalHlyGained: number;
  hlyDiscounted: number;
  nearTermHly: number; // 10-year impact
  hlyByDecade: Record<number, number>;
  cohortBreakdown: Record<string, number>;
  yearlyResults: YearlyResult[];
  casesPreventedTotal: number;
  deathsPreventedTotal: number;
}

export interface YearlyResult {
  year: number;
  baselineHly: number;
  interventionHly: number;
  hlyGained: number;
  cumulativeHlyGained: number;
  rampUpFactor: number;
}

// ============================================================================
// Initialization
// ============================================================================

/**
 * Initialize cohorts from population, prevalence, and age distribution
 */
export function initializeCohorts(
  population: number,
  prevalence: number,
  country: string,
  ageMin: number = 0,
  ageMax: number = 99
): Cohort[] {
  const ageDistribution = getAgeDistribution(country);
  const cohorts: Cohort[] = [];

  for (let age = 0; age < 100; age++) {
    const popAtAge = population * ageDistribution[age];

    // Only apply prevalence to ages within target range
    const isInTargetRange = age >= ageMin && age <= ageMax;
    const effectivePrevalence = isInTargetRange ? prevalence : 0;

    cohorts.push({
      age,
      healthy: popAtAge * (1 - effectivePrevalence),
      diseased: popAtAge * effectivePrevalence,
    });
  }

  return cohorts;
}

// ============================================================================
// Transition Logic
// ============================================================================

/**
 * Apply one year of transitions to a single cohort
 */
function applyTransitions(
  cohort: Cohort,
  params: LifeTableParams,
  backgroundMortality: number
): { newCohort: Cohort; newIncident: number; newRemission: number; deaths: number } {
  const { incidenceRate: i, remissionRate: r, mortalityRelativeRisk: RR } = params;

  // Excess mortality for diseased state
  const excessMortality = backgroundMortality * RR;

  // Calculate transitions (continuous-time approximation)
  // Using 1-year discrete approximation of hazard rates

  // Healthy → Diseased (incidence)
  const newIncident = cohort.healthy * i;

  // Diseased → Healthy (remission)
  const newRemission = cohort.diseased * r;

  // Healthy → Dead (background mortality)
  const healthyDeaths = (cohort.healthy - newIncident) * backgroundMortality;

  // Diseased → Dead (excess mortality)
  const diseasedDeaths = (cohort.diseased + newIncident - newRemission) * excessMortality;

  const totalDeaths = healthyDeaths + diseasedDeaths;

  // Calculate new state
  const newHealthy = Math.max(
    0,
    cohort.healthy - newIncident + newRemission - healthyDeaths
  );
  const newDiseased = Math.max(
    0,
    cohort.diseased + newIncident - newRemission - diseasedDeaths
  );

  return {
    newCohort: {
      age: cohort.age + 1,
      healthy: newHealthy,
      diseased: newDiseased,
    },
    newIncident,
    newRemission,
    deaths: totalDeaths,
  };
}

/**
 * Apply one year of transitions to all cohorts
 */
export function stepYear(
  cohorts: Cohort[],
  params: LifeTableParams,
  addBirths: boolean = false
): { newCohorts: Cohort[]; totalIncident: number; totalRemission: number; totalDeaths: number } {
  const newCohorts: Cohort[] = [];
  let totalIncident = 0;
  let totalRemission = 0;
  let totalDeaths = 0;

  // Process each cohort except the oldest (they die off)
  for (let i = 0; i < cohorts.length - 1; i++) {
    const cohort = cohorts[i];
    const mortality = getMortalityRate(params.country, cohort.age, params.sex);

    const result = applyTransitions(cohort, params, mortality);

    newCohorts.push(result.newCohort);
    totalIncident += result.newIncident;
    totalRemission += result.newRemission;
    totalDeaths += result.deaths;
  }

  // Handle oldest cohort - they all die
  const oldestCohort = cohorts[cohorts.length - 1];
  totalDeaths += oldestCohort.healthy + oldestCohort.diseased;

  // Add births if enabled
  if (addBirths) {
    const birthRate = getBirthRate(params.country) / 1000; // Convert from per 1000
    const totalPop = cohorts.reduce((sum, c) => sum + c.healthy + c.diseased, 0);
    const newBirths = totalPop * birthRate;

    // Insert newborns at age 0
    newCohorts.unshift({
      age: 0,
      healthy: newBirths,
      diseased: 0,
    });
  }

  return { newCohorts, totalIncident, totalRemission, totalDeaths };
}

/**
 * Calculate HLY for current state
 * HLY = healthy years + diseased years weighted by (1 - disability_weight)
 */
export function calculateYearlyHly(
  cohorts: Cohort[],
  disabilityWeight: number
): number {
  const utilityWeight = 1 - disabilityWeight;

  return cohorts.reduce((total, cohort) => {
    // Full HLY for healthy, weighted HLY for diseased
    return total + cohort.healthy + cohort.diseased * utilityWeight;
  }, 0);
}

// ============================================================================
// Full Simulation
// ============================================================================

/**
 * Run full simulation over horizon years
 */
export function runSimulation(
  initialCohorts: Cohort[],
  params: LifeTableParams,
  horizonYears: number,
  addBirths: boolean = false
): SimulationState[] {
  const states: SimulationState[] = [];
  let currentCohorts = initialCohorts;
  let cumulativeHly = 0;
  let totalDead = 0;

  for (let year = 0; year <= horizonYears; year++) {
    const totalHealthy = currentCohorts.reduce((sum, c) => sum + c.healthy, 0);
    const totalDiseased = currentCohorts.reduce((sum, c) => sum + c.diseased, 0);
    const hlyThisYear = calculateYearlyHly(currentCohorts, params.disabilityWeight);
    cumulativeHly += hlyThisYear;

    states.push({
      year,
      cohorts: currentCohorts.map((c) => ({ ...c })), // Deep copy
      totalHealthy,
      totalDiseased,
      totalDead,
      hlyThisYear,
      cumulativeHly,
      newIncidentCases: 0, // Will be set below
      newRemissions: 0,
      newDeaths: 0,
    });

    if (year < horizonYears) {
      const result = stepYear(currentCohorts, params, addBirths);
      currentCohorts = result.newCohorts;
      totalDead += result.totalDeaths;

      // Update the current state with transition info
      states[year].newIncidentCases = result.totalIncident;
      states[year].newRemissions = result.totalRemission;
      states[year].newDeaths = result.totalDeaths;
    }
  }

  return states;
}

/**
 * Apply intervention effects to parameters
 */
function applyIntervention(
  params: LifeTableParams,
  intervention: InterventionParams,
  year: number
): LifeTableParams {
  // Calculate ramp-up factor
  const yearsActive = year - intervention.onsetYear;
  if (yearsActive < 0) return params;

  const rampUpFactor = Math.min(1, yearsActive / Math.max(1, intervention.rampUpYears));

  // Calculate effective reduction
  const effectiveReduction =
    intervention.efficacy *
    intervention.coverageRate *
    intervention.implementationFactor *
    rampUpFactor;

  const newParams = { ...params };

  switch (intervention.targetParameter) {
    case 'incidence':
      newParams.incidenceRate = params.incidenceRate * (1 - effectiveReduction);
      break;
    case 'mortality':
      // Reduce excess mortality (RR approaches 1)
      const rrReduction = (params.mortalityRelativeRisk - 1) * effectiveReduction;
      newParams.mortalityRelativeRisk = params.mortalityRelativeRisk - rrReduction;
      break;
    case 'remission':
      // Increase remission rate
      newParams.remissionRate = params.remissionRate * (1 + effectiveReduction);
      break;
    case 'disability':
      // Reduce disability weight
      newParams.disabilityWeight = params.disabilityWeight * (1 - effectiveReduction);
      break;
  }

  return newParams;
}

/**
 * Run intervention simulation and calculate impact vs baseline
 */
export function runInterventionSimulation(
  initialCohorts: Cohort[],
  baselineParams: LifeTableParams,
  intervention: InterventionParams,
  horizonYears: number,
  discountRate: number = 0,
  addBirths: boolean = false
): ImpactResult {
  // Run baseline simulation
  const baselineStates = runSimulation(
    initialCohorts,
    baselineParams,
    horizonYears,
    addBirths
  );

  // Run intervention simulation (dynamic parameters)
  let interventionCohorts = initialCohorts.map((c) => ({ ...c }));
  const interventionStates: SimulationState[] = [];
  let cumulativeHly = 0;
  let totalDead = 0;

  for (let year = 0; year <= horizonYears; year++) {
    const yearParams = applyIntervention(baselineParams, intervention, year);

    const totalHealthy = interventionCohorts.reduce((sum, c) => sum + c.healthy, 0);
    const totalDiseased = interventionCohorts.reduce((sum, c) => sum + c.diseased, 0);
    const hlyThisYear = calculateYearlyHly(interventionCohorts, yearParams.disabilityWeight);
    cumulativeHly += hlyThisYear;

    interventionStates.push({
      year,
      cohorts: interventionCohorts.map((c) => ({ ...c })),
      totalHealthy,
      totalDiseased,
      totalDead,
      hlyThisYear,
      cumulativeHly,
      newIncidentCases: 0,
      newRemissions: 0,
      newDeaths: 0,
    });

    if (year < horizonYears) {
      const result = stepYear(interventionCohorts, yearParams, addBirths);
      interventionCohorts = result.newCohorts;
      totalDead += result.totalDeaths;

      interventionStates[year].newIncidentCases = result.totalIncident;
      interventionStates[year].newRemissions = result.totalRemission;
      interventionStates[year].newDeaths = result.totalDeaths;
    }
  }

  // Calculate impact
  return calculateImpact(
    baselineStates,
    interventionStates,
    discountRate,
    intervention.onsetYear,
    intervention.rampUpYears
  );
}

/**
 * Calculate HLY difference between baseline and intervention scenarios
 */
export function calculateImpact(
  baselineResults: SimulationState[],
  interventionResults: SimulationState[],
  discountRate: number = 0,
  onsetYear: number = 0,
  rampUpYears: number = 3
): ImpactResult {
  const yearlyResults: YearlyResult[] = [];
  let totalHlyGained = 0;
  let hlyDiscounted = 0;
  let nearTermHly = 0;
  let casesPreventedTotal = 0;
  let deathsPreventedTotal = 0;

  const hlyByDecade: Record<number, number> = {};
  const cohortBreakdown: Record<string, number> = {
    '0-19': 0,
    '20-39': 0,
    '40-59': 0,
    '60-79': 0,
    '80+': 0,
  };

  for (let year = 0; year < baselineResults.length; year++) {
    const baselineHly = baselineResults[year].hlyThisYear;
    const interventionHly = interventionResults[year].hlyThisYear;
    const hlyGained = interventionHly - baselineHly;

    // Calculate ramp-up factor for display
    const yearsActive = year - onsetYear;
    const rampUpFactor =
      yearsActive < 0 ? 0 : Math.min(1, yearsActive / Math.max(1, rampUpYears));

    totalHlyGained += hlyGained;

    // Apply discounting
    const discountFactor = Math.pow(1 + discountRate, -year);
    hlyDiscounted += hlyGained * discountFactor;

    // Near-term (10-year) impact
    if (year <= 10) {
      nearTermHly += hlyGained;
    }

    // By decade
    const decade = Math.floor(year / 10) * 10;
    hlyByDecade[decade] = (hlyByDecade[decade] || 0) + hlyGained;

    // Track cases and deaths prevented
    const baselineCases = baselineResults[year].newIncidentCases;
    const interventionCases = interventionResults[year].newIncidentCases;
    casesPreventedTotal += baselineCases - interventionCases;

    const baselineDeaths = baselineResults[year].newDeaths;
    const interventionDeaths = interventionResults[year].newDeaths;
    deathsPreventedTotal += baselineDeaths - interventionDeaths;

    yearlyResults.push({
      year,
      baselineHly,
      interventionHly,
      hlyGained,
      cumulativeHlyGained: totalHlyGained,
      rampUpFactor,
    });
  }

  // Calculate cohort breakdown using final year
  if (interventionResults.length > 0) {
    const finalState = interventionResults[interventionResults.length - 1];
    for (const cohort of finalState.cohorts) {
      const hly = cohort.healthy + cohort.diseased * (1 - 0.1); // Approximate utility
      if (cohort.age < 20) cohortBreakdown['0-19'] += hly;
      else if (cohort.age < 40) cohortBreakdown['20-39'] += hly;
      else if (cohort.age < 60) cohortBreakdown['40-59'] += hly;
      else if (cohort.age < 80) cohortBreakdown['60-79'] += hly;
      else cohortBreakdown['80+'] += hly;
    }
  }

  return {
    totalHlyGained,
    hlyDiscounted,
    nearTermHly,
    hlyByDecade,
    cohortBreakdown,
    yearlyResults,
    casesPreventedTotal,
    deathsPreventedTotal,
  };
}

// ============================================================================
// Simplified Interface (for backward compatibility)
// ============================================================================

export interface SimpleSimulationInput {
  country: string;
  targetPopulation: number;
  prevalence: number;
  incidenceRate: number;
  remissionRate: number;
  mortalityRelativeRisk: number;
  disabilityWeight: number;
  efficacy: number;
  coverageRate: number;
  implementationFactor: number;
  targetParameter: 'incidence' | 'mortality' | 'remission' | 'disability';
  horizonYears: number;
  discountRate: number;
  ageMin?: number;
  ageMax?: number;
  onsetYear?: number;
  rampUpYears?: number;
  budgetUsd?: number;
  vslyUsd?: number;
}

export interface SimpleSimulationResult {
  totalHlyGained: number;
  hlyDiscounted: number;
  nearTermHly: number;
  hlyByDecade: Record<number, number>;
  cohortBreakdown: Record<string, number>;
  dollarValue: number;
  costPerHly: number;
  casesPreventedTotal: number;
  casesPreventedPerYear: number;
  deathsPreventedTotal: number;
  yearlyResults: YearlyResult[];
}

/**
 * Run a complete simulation with simplified input interface
 */
export function runSimpleSimulation(
  input: SimpleSimulationInput
): SimpleSimulationResult {
  // Initialize cohorts
  const initialCohorts = initializeCohorts(
    input.targetPopulation,
    input.prevalence,
    input.country,
    input.ageMin ?? 0,
    input.ageMax ?? 99
  );

  // Set up baseline parameters
  const baselineParams: LifeTableParams = {
    incidenceRate: input.incidenceRate,
    remissionRate: input.remissionRate,
    mortalityRelativeRisk: input.mortalityRelativeRisk,
    disabilityWeight: input.disabilityWeight,
    country: input.country,
  };

  // Set up intervention
  const intervention: InterventionParams = {
    efficacy: input.efficacy,
    coverageRate: input.coverageRate,
    implementationFactor: input.implementationFactor,
    targetParameter: input.targetParameter,
    onsetYear: input.onsetYear ?? 1,
    rampUpYears: input.rampUpYears ?? 3,
  };

  // Run simulation
  const impact = runInterventionSimulation(
    initialCohorts,
    baselineParams,
    intervention,
    input.horizonYears,
    input.discountRate,
    false // Don't add births for now
  );

  // Calculate economic values
  const vsly = input.vslyUsd ?? 50000;
  const budget = input.budgetUsd ?? 1000000;
  const dollarValue = impact.totalHlyGained * vsly;
  const costPerHly = impact.totalHlyGained > 0 ? budget / impact.totalHlyGained : Infinity;

  // Calculate average cases prevented per year
  const casesPreventedPerYear =
    input.horizonYears > 0 ? impact.casesPreventedTotal / input.horizonYears : 0;

  return {
    totalHlyGained: impact.totalHlyGained,
    hlyDiscounted: impact.hlyDiscounted,
    nearTermHly: impact.nearTermHly,
    hlyByDecade: impact.hlyByDecade,
    cohortBreakdown: impact.cohortBreakdown,
    dollarValue,
    costPerHly,
    casesPreventedTotal: impact.casesPreventedTotal,
    casesPreventedPerYear,
    deathsPreventedTotal: impact.deathsPreventedTotal,
    yearlyResults: impact.yearlyResults,
  };
}
