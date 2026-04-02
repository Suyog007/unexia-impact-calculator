/**
 * Life Table Engine Types
 *
 * Core type definitions for the multi-state life table calculation engine.
 * Based on the standard epidemiological multi-state model with matrix exponential propagation.
 */

// ============================================================================
// State Definitions
// ============================================================================

/**
 * Living state indices for the multi-state model.
 * Dead is an absorbing state, not tracked in the living states array.
 */
export enum LivingState {
  Healthy = 0,
  X = 1,
  // Future extensions for multiple diseases:
  // X2 = 2,
  // X12 = 3,  // Co-morbid state
}

export const LIVING_STATE_NAMES = ['Healthy', 'X'] as const;
export type LivingStateName = (typeof LIVING_STATE_NAMES)[number];

// ============================================================================
// Parameter Cube Types (JSON Schema Compliant)
// ============================================================================

/**
 * Parameter types stored in the cube
 */
export type ParameterType =
  | 'transition_hazard'  // Hazard rate between living states
  | 'mortality_hazard'   // Hazard rate from living state to dead
  | 'utility_weight'     // Quality of life weight for state
  | 'birth_count';       // Number of births entering age 0

/**
 * A single parameter record in the cube
 */
export interface ParameterRecord {
  year: number;
  age: number;
  sex?: string | null;
  sourceState?: string | null;     // For transition_hazard
  destState?: string | null;       // For transition_hazard
  state?: string | null;           // For utility_weight and mortality_hazard
  parameterType: ParameterType;
  value: number;
  metadata?: Record<string, unknown>;
}

/**
 * The complete parameter cube structure
 */
export interface ParameterCube {
  scenarioId: string;
  horizonYears: number;
  maxAge: number;                     // Usually 99
  sexDimensionEnabled: boolean;
  livingStates: LivingStateName[];
  parameterRecords: ParameterRecord[];
}

// ============================================================================
// Cell Parameters
// ============================================================================

/**
 * Parameters for a single cell (year × age) in the one-disease model
 */
export interface CellParametersOneDisease {
  incidenceHX: number;      // Hazard: Healthy → Diseased (i)
  remissionXH: number;      // Hazard: Diseased → Healthy (r)
  mortalityH: number;       // Hazard: Healthy → Dead (μH)
  mortalityX: number;       // Hazard: Diseased → Dead (μX = μH × RR)
  utilityH: number;         // Utility weight for healthy state (usually 1.0)
  utilityX: number;         // Utility weight for diseased state (1 - disabilityWeight)
}

/**
 * Generic cell parameters for n-state model
 */
export interface CellParametersGeneric {
  livingHazards: number[][];     // [source][dest] = hazard rate
  mortalityHazards: number[];    // [state] = mortality hazard
  utilities: number[];           // [state] = utility weight
}

// ============================================================================
// Population State
// ============================================================================

/**
 * Population state as a vector of living state occupancies
 */
export interface PopulationState {
  living: number[];   // [H, X] for one-disease model
}

// ============================================================================
// Cell Result
// ============================================================================

/**
 * Result of solving a single cell (year × age)
 */
export interface CellResult {
  year: number;
  age: number;
  startState: number[];                   // y(0) - population at start
  endState: number[];                     // y(1) - population at end
  statePersonTime: number[];              // L_j - integrated person-time by state
  utilityAdjustedPersonTime: number;      // L* = Σ(utility[j] × personTime[j])
  deathsDuringInterval: number;           // Mass balance: start_alive - end_alive
}

// ============================================================================
// Scenario Results
// ============================================================================

/**
 * Complete result of running a scenario
 */
export interface ScenarioResult {
  scenarioId: string;
  totalHLY: number;
  totalHLYDiscounted: number;
  cells: CellResult[];
  hlyByYear: number[];
  hlyByAge: number[];
  totalDeaths: number;
}

/**
 * Comparison between baseline and intervention scenarios
 */
export interface ImpactComparison {
  baselineScenarioId: string;
  interventionScenarioId: string;
  hlyGained: number;
  hlyGainedDiscounted: number;
  qalyGained: number;      // Under enforced assumptions, equals hlyGained
  dalysAverted: number;    // Under enforced assumptions, equals hlyGained
  deathsAverted: number;
  hlyGainedByYear: number[];
  hlyGainedByAge: number[];
}

// ============================================================================
// Intervention Configuration
// ============================================================================

/**
 * Target of an intervention effect
 */
export type InterventionTarget =
  | 'incidence'     // Reduces new cases
  | 'mortality'     // Reduces excess mortality
  | 'remission'     // Increases recovery
  | 'disability';   // Reduces disability weight

/**
 * Configuration for applying an intervention
 */
export interface InterventionConfig {
  targetParameter: InterventionTarget;
  efficacy: number;              // Base reduction (0-1)
  coverageRate: number;          // Population coverage (0-1)
  implementationFactor: number;  // Real-world effectiveness (0-1)
  onsetYear: number;             // First year of effect
  rampUpYears: number;           // Years to reach full effect
}

// ============================================================================
// Simulation Input
// ============================================================================

/**
 * High-level simulation input (before cube construction)
 */
export interface SimulationInput {
  // Identifiers
  scenarioId: string;
  country: string;

  // Population
  targetPopulation: number;
  prevalence: number;
  ageMin: number;
  ageMax: number;

  // Disease parameters (as annual probabilities - will be converted to hazards)
  incidenceRate: number;         // Annual probability of becoming diseased
  remissionRate: number;         // Annual probability of recovery
  mortalityRelativeRisk: number; // RR for diseased vs healthy mortality
  disabilityWeight: number;      // Disability weight (0-1)

  // Simulation settings
  horizonYears: number;
  discountRate: number;

  // Optional
  sex?: 'male' | 'female' | 'combined';
  includeBirths?: boolean;
}

/**
 * Complete input for running a comparative simulation
 */
export interface ComparativeSimulationInput {
  baseline: SimulationInput;
  intervention: InterventionConfig;
  budgetUsd?: number;
  vslyUsd?: number;
}

// ============================================================================
// Final Output
// ============================================================================

/**
 * Complete simulation output with economic values
 */
export interface SimulationOutput {
  // Core impact metrics
  totalHlyGained: number;
  hlyDiscounted: number;
  nearTermHly: number;              // 10-year impact

  // Breakdown
  hlyByDecade: Record<number, number>;
  cohortBreakdown: Record<string, number>;
  yearlyResults: YearlyResult[];

  // Counts
  casesPreventedTotal: number;
  casesPreventedPerYear: number;
  deathsPreventedTotal: number;

  // Economic
  dollarValue: number;
  costPerHly: number;
}

/**
 * Per-year results for detailed analysis
 */
export interface YearlyResult {
  year: number;
  baselineHly: number;
  interventionHly: number;
  hlyGained: number;
  cumulativeHlyGained: number;
  rampUpFactor: number;
}

// ============================================================================
// Numerical Validation
// ============================================================================

/**
 * Tolerance settings for numerical validation
 */
export interface NumericalTolerances {
  massBalanceTolerance: number;      // Max allowed mass balance error
  negativeStateTolerance: number;    // Max negative state value (floating point)
  personTimeExceedTolerance: number; // Max utility-adjusted > raw person-time
}

export const DEFAULT_TOLERANCES: NumericalTolerances = {
  massBalanceTolerance: 1e-6,
  negativeStateTolerance: 1e-10,
  personTimeExceedTolerance: 1e-10,
};

/**
 * Validation result for a cell computation
 */
export interface CellValidation {
  isValid: boolean;
  massBalanceError: number;
  hasNegativeStates: boolean;
  negativeStateValues: number[];
  utilityExceedsRaw: boolean;
}
