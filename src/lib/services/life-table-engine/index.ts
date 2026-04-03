/**
 * Life Table Engine - Public API
 *
 * Multi-state cohort simulation model for calculating health impact (HLY gained).
 *
 * Mathematical Foundation:
 * - State propagation via matrix exponential: y(1) = e^A · y(0)
 * - Person-time integration via trapezoid quadrature
 * - Utility-adjusted person-time (HLY) calculation
 *
 * Usage:
 * ```typescript
 * import { runComparativeSimulation } from '@/lib/services/life-table-engine';
 *
 * const result = runComparativeSimulation({
 *   baseline: {
 *     scenarioId: 'georgia-tobacco-baseline',
 *     country: 'GE',
 *     targetPopulation: 450000,
 *     prevalence: 0.273,
 *     incidenceRate: 0.05,
 *     remissionRate: 0.02,
 *     mortalityRelativeRisk: 1.8,
 *     disabilityWeight: 0.32,
 *     horizonYears: 50,
 *     discountRate: 0.03,
 *     ageMin: 25,
 *     ageMax: 65,
 *   },
 *   intervention: {
 *     targetParameter: 'incidence',
 *     efficacy: 0.10,
 *     coverageRate: 0.85,
 *     implementationFactor: 0.90,
 *     onsetYear: 1,
 *     rampUpYears: 3,
 *   },
 *   budgetUsd: 1_500_000,
 *   vslyUsd: 85_000,
 * });
 *
 * console.log(`HLY Gained: ${result.totalHlyGained}`);
 * console.log(`Cost per HLY: $${result.costPerHly.toFixed(2)}`);
 * ```
 */

// ============================================================================
// Types - Re-export all type definitions
// ============================================================================

export type {
  // State definitions
  LivingStateName,

  // Parameter cube
  ParameterType,
  ParameterRecord,
  ParameterCube,

  // Cell parameters
  CellParametersOneDisease,
  CellParametersGeneric,

  // Population
  PopulationState,

  // Results
  CellResult,
  ScenarioResult,
  ImpactComparison,

  // Intervention
  InterventionTarget,
  InterventionConfig,

  // Input/Output
  SimulationInput,
  ComparativeSimulationInput,
  SimulationOutput,
  YearlyResult,

  // Validation
  NumericalTolerances,
  CellValidation,
} from './types';

export { LivingState, LIVING_STATE_NAMES, DEFAULT_TOLERANCES } from './types';

// ============================================================================
// Math Utilities - Export for advanced use cases
// ============================================================================

export {
  // Hazard conversions
  probabilityToHazard,
  hazardToProbability,
  validateHazardConversion,

  // Matrix construction
  buildTransitionMatrixOneDisease,
  buildGeneratorMatrix,
  validateGeneratorMatrix,

  // Matrix operations
  matrixExponential,
  matrixExponentialAtTime,
  matrixVectorMultiply,
  scaleMatrix,
  addMatrices,
  identityMatrix,
  sumVector,

  // Utility calculations
  calculateDiseaseUtility,
  calculateExcessMortality,
} from './math';

// ============================================================================
// Cell Solver - Export for testing and advanced use
// ============================================================================

export {
  DEFAULT_QUADRATURE_POINTS,
  solveCell,
  solveCellWithMetadata,
  validateCellResult,
  precomputeExponentials,
  solveCellWithPrecomputed,
  solveCellSimple,
} from './solver';

// ============================================================================
// Simulation - Core simulation functions
// ============================================================================

export {
  // Constants
  TERMINAL_AGE,
  TERMINAL_MORTALITY_HAZARD,

  // Parameter handling
  getCellParametersFromCube,
  buildParameterCube,
  validateParameterCubeCompleteness,

  // Population
  initializePopulation,

  // Scenario execution
  runScenario,
  compareScenarios,
  runSimulationFromInput,
} from './simulation';

export type { ParameterCubeValidation } from './simulation';

// ============================================================================
// Intervention - High-level API
// ============================================================================

export {
  // Core function
  applyIntervention,
  runComparativeSimulation,

  // Utilities
  calculateMaxPotentialImpact,
  validateInterventionConfig,
} from './intervention';
