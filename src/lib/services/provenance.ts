/**
 * Data structures for tracking data provenance and AI estimation results.
 */

export enum DataProvenance {
  GBD_API = 'gbd_api',
  UN_WPP_API = 'un_wpp_api',
  STATIC_FALLBACK = 'static_fallback',
  AI_ESTIMATED = 'ai_estimated',
  USER_OVERRIDE = 'user_override',
  DEFAULT = 'default',
}

export interface SourceReference {
  name: string;
  url?: string | null;
  type?: string | null; // who, gbd, survey, study, report, database, etc.
}

export interface FieldEstimate {
  value: number;
  provenance: DataProvenance;
  confidence: 'high' | 'medium' | 'low';
  reasoning?: string | null;
  sources: SourceReference[];
  caveats: string[];
  bounds?: [number, number] | null;
  requiresReview: boolean;
}

export interface AIEstimationResult {
  // Core epidemiological parameters
  baselinePrevalence: FieldEstimate;
  disabilityWeight: FieldEstimate;
  incidenceRate: FieldEstimate;
  remissionRate: FieldEstimate;
  mortalityRelativeRisk: FieldEstimate;
  averageYearsWithDisease: FieldEstimate;
  vslyUsd: FieldEstimate;

  // Context
  country: string;
  disease: string;
  interventionContext?: string | null;

  // Audit trail
  rawLlmResponse?: string | null;
  modelUsed?: string | null;
  timestamp: string;
  overallConfidence: 'high' | 'medium' | 'low';
  overallCaveats: string[];
  recommendations: string[];
}

// Conservative bounds for each parameter type
export const PARAMETER_BOUNDS: Record<string, [number, number]> = {
  baselinePrevalence: [0.001, 0.8], // 0.1% to 80%
  disabilityWeight: [0.01, 0.95], // 0.01 to 0.95 (GBD standard range)
  incidenceRate: [0.0001, 0.2], // 0.01% to 20% annual incidence
  remissionRate: [0.0, 0.5], // 0% to 50% annual remission
  mortalityRelativeRisk: [1.0, 10.0], // 1.0 to 10.0 RR
  averageYearsWithDisease: [1.0, 50.0], // 1 to 50 years
  vslyUsd: [5000, 500000], // $5K to $500K
};

// Default values for each parameter (conservative estimates)
export const PARAMETER_DEFAULTS: Record<string, number> = {
  baselinePrevalence: 0.1,
  disabilityWeight: 0.28,
  incidenceRate: 0.02,
  remissionRate: 0.05,
  mortalityRelativeRisk: 1.5,
  averageYearsWithDisease: 15.0,
  vslyUsd: 50000,
};

export function getFieldsRequiringReview(result: AIEstimationResult): string[] {
  const fields: string[] = [];
  const fieldNames = [
    'baselinePrevalence',
    'disabilityWeight',
    'incidenceRate',
    'remissionRate',
    'mortalityRelativeRisk',
    'averageYearsWithDisease',
    'vslyUsd',
  ] as const;

  for (const fieldName of fieldNames) {
    const estimate = result[fieldName];
    if (estimate.requiresReview) {
      fields.push(fieldName);
    }
  }
  return fields;
}

export function getAiEstimatedFields(result: AIEstimationResult): string[] {
  const fields: string[] = [];
  const fieldNames = [
    'baselinePrevalence',
    'disabilityWeight',
    'incidenceRate',
    'remissionRate',
    'mortalityRelativeRisk',
    'averageYearsWithDisease',
    'vslyUsd',
  ] as const;

  for (const fieldName of fieldNames) {
    const estimate = result[fieldName];
    if (estimate.provenance === DataProvenance.AI_ESTIMATED) {
      fields.push(fieldName);
    }
  }
  return fields;
}

export function fieldEstimateToDict(estimate: FieldEstimate): Record<string, unknown> {
  return {
    value: estimate.value,
    provenance: estimate.provenance,
    confidence: estimate.confidence,
    reasoning: estimate.reasoning,
    sources: estimate.sources,
    caveats: estimate.caveats,
    bounds: estimate.bounds,
    requires_review: estimate.requiresReview,
  };
}

export function aiEstimationResultToDict(result: AIEstimationResult): Record<string, unknown> {
  return {
    baseline_prevalence: fieldEstimateToDict(result.baselinePrevalence),
    disability_weight: fieldEstimateToDict(result.disabilityWeight),
    incidence_rate: fieldEstimateToDict(result.incidenceRate),
    remission_rate: fieldEstimateToDict(result.remissionRate),
    mortality_relative_risk: fieldEstimateToDict(result.mortalityRelativeRisk),
    average_years_with_disease: fieldEstimateToDict(result.averageYearsWithDisease),
    vsly_usd: fieldEstimateToDict(result.vslyUsd),
    country: result.country,
    disease: result.disease,
    intervention_context: result.interventionContext,
    model_used: result.modelUsed,
    timestamp: result.timestamp,
    overall_confidence: result.overallConfidence,
    overall_caveats: result.overallCaveats,
    recommendations: result.recommendations,
    fields_requiring_review: getFieldsRequiringReview(result),
    ai_estimated_fields: getAiEstimatedFields(result),
  };
}

export function getMetadata(result: AIEstimationResult): Record<string, unknown> {
  return {
    model_used: result.modelUsed,
    timestamp: result.timestamp,
    overall_confidence: result.overallConfidence,
    overall_caveats: result.overallCaveats,
    recommendations: result.recommendations,
    fields_requiring_review: getFieldsRequiringReview(result),
    ai_estimated_fields: getAiEstimatedFields(result),
  };
}
