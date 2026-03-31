/**
 * High-level data service for orchestrating data fetching.
 */

import { estimateBaselineData } from './ai-baseline';
import { AIEstimationResult, getMetadata } from './provenance';

export interface BaselineData {
  country: string;
  disease: string;
  baselinePrevalence: number;
  disabilityWeight: number;
  averageYearsWithDisease: number;
  vslyUsd: number;
  defaultEfficacy: number;
  dataSource: string;

  // Optional detailed parameters
  incidenceRate?: number | null;
  remissionRate?: number | null;
  mortalityRelativeRisk?: number | null;

  // Provenance tracking
  fieldProvenance?: Record<string, string> | null;
  fieldConfidence?: Record<string, string> | null;
  fieldReasoning?: Record<string, string> | null;
  fieldSources?: Record<string, Array<{ name: string; url?: string | null; type?: string | null }>> | null;
  aiEstimationMetadata?: Record<string, unknown> | null;
  requiresReview: boolean;
  reviewFlags?: string[] | null;
}

export interface ProjectData {
  baseline: BaselineData;
  targetPopulationSize: number;
  dataQuality: Record<string, unknown>;
}

function extractSources(
  estimate: AIEstimationResult[keyof Pick<AIEstimationResult, 'baselinePrevalence' | 'disabilityWeight' | 'incidenceRate' | 'remissionRate' | 'mortalityRelativeRisk' | 'averageYearsWithDisease' | 'vslyUsd'>]
): Array<{ name: string; url?: string | null; type?: string | null }> {
  if (!('sources' in estimate) || !estimate.sources) return [];
  return estimate.sources.map((s) => ({
    name: s.name,
    url: s.url,
    type: s.type,
  }));
}

export async function getProjectData(
  country: string,
  disease: string,
  targetPopulationSize: number,
  interventionContext?: string
): Promise<ProjectData> {
  console.log(`Fetching project data for ${country}/${disease}`);

  // Get baseline health data with AI estimation
  const aiResult = await estimateBaselineData(country, disease, {
    interventionDetails: interventionContext,
  });

  // Convert AIEstimationResult to BaselineData
  const reviewFlags: string[] = [];
  const fieldProvenance: Record<string, string> = {};
  const fieldConfidence: Record<string, string> = {};
  const fieldReasoning: Record<string, string> = {};
  const fieldSources: Record<string, Array<{ name: string; url?: string | null; type?: string | null }>> = {};

  // Process each field
  const fields = [
    ['baselinePrevalence', aiResult.baselinePrevalence],
    ['disabilityWeight', aiResult.disabilityWeight],
    ['vslyUsd', aiResult.vslyUsd],
    ['averageYearsWithDisease', aiResult.averageYearsWithDisease],
    ['incidenceRate', aiResult.incidenceRate],
    ['remissionRate', aiResult.remissionRate],
    ['mortalityRelativeRisk', aiResult.mortalityRelativeRisk],
  ] as const;

  for (const [fieldName, estimate] of fields) {
    fieldProvenance[fieldName] = 'ai_estimated';
    fieldConfidence[fieldName] = estimate.confidence;
    fieldReasoning[fieldName] = estimate.reasoning ?? '';
    fieldSources[fieldName] = extractSources(estimate);
    if (estimate.requiresReview) {
      reviewFlags.push(fieldName);
    }
  }

  // Default efficacy
  const defaultEfficacy = 0.1;
  fieldProvenance['defaultEfficacy'] = 'ai_estimated';
  fieldConfidence['defaultEfficacy'] = 'medium';

  const baseline: BaselineData = {
    country,
    disease,
    baselinePrevalence: aiResult.baselinePrevalence.value,
    disabilityWeight: aiResult.disabilityWeight.value,
    averageYearsWithDisease: aiResult.averageYearsWithDisease.value,
    vslyUsd: aiResult.vslyUsd.value,
    defaultEfficacy,
    dataSource: 'ai_estimated',
    incidenceRate: aiResult.incidenceRate.value,
    remissionRate: aiResult.remissionRate.value,
    mortalityRelativeRisk: aiResult.mortalityRelativeRisk.value,
    fieldProvenance,
    fieldConfidence,
    fieldReasoning,
    fieldSources,
    aiEstimationMetadata: getMetadata(aiResult),
    requiresReview: reviewFlags.length > 0,
    reviewFlags: reviewFlags.length > 0 ? reviewFlags : null,
  };

  console.log(
    `Baseline data: prevalence=${baseline.baselinePrevalence}, ` +
      `dw=${baseline.disabilityWeight}, vsly=${baseline.vslyUsd}`
  );

  // Check data quality
  const dataQuality = {
    country,
    disease,
    sources: {
      ai_estimation: true,
    },
    complete: true,
    ai_is_primary: true,
  };

  return {
    baseline,
    targetPopulationSize,
    dataQuality,
  };
}

export function getSupportedCountries(): string[] {
  // For MVP, AI works for any country
  return ['georgia', 'kenya', 'india', 'bangladesh', 'nepal'];
}

export function getSupportedInterventions(): Array<{
  id: string;
  name: string;
  disease_targets: string[];
  typical_efficacy_range: [number, number];
}> {
  return [
    {
      id: 'tobacco_tax',
      name: 'Tobacco Tax',
      disease_targets: ['tobacco', 'cardiovascular'],
      typical_efficacy_range: [0.08, 0.15],
    },
    {
      id: 'salt_reduction',
      name: 'Salt Reduction',
      disease_targets: ['salt', 'hypertension', 'cardiovascular'],
      typical_efficacy_range: [0.05, 0.12],
    },
    {
      id: 'screening',
      name: 'Health Screening',
      disease_targets: ['cardiovascular', 'diabetes'],
      typical_efficacy_range: [0.1, 0.25],
    },
    {
      id: 'behavior_change',
      name: 'Behavior Change Campaign',
      disease_targets: ['tobacco', 'cardiovascular'],
      typical_efficacy_range: [0.03, 0.08],
    },
  ];
}
