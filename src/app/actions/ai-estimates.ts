'use server';

/**
 * Server action for fetching AI-estimated epidemiological parameters.
 */

import { apiFetch } from '@/lib/api-client';

export interface FieldEstimateUI {
  value: number;
  confidence: 'high' | 'medium' | 'low';
  sources: Array<{ name: string; url?: string | null; type?: string | null }>;
  reasoning?: string | null;
  provenance: 'ai_estimated' | 'user_override';
}

export interface AIEstimatesResult {
  incidenceRate: FieldEstimateUI;
  remissionRate: FieldEstimateUI;
  mortalityRelativeRisk: FieldEstimateUI;
  disabilityWeight: FieldEstimateUI;
  baselinePrevalence: FieldEstimateUI;
  averageYearsWithDisease: FieldEstimateUI;
  vslyUsd: FieldEstimateUI;
  timestamp: string;
  modelUsed?: string | null;
  overallConfidence: 'high' | 'medium' | 'low';
  overallCaveats: string[];
  recommendations: string[];
}

export interface ActionResult<T> {
  success: boolean;
  data?: T;
  error?: string;
}

/**
 * Fetch AI-estimated epidemiological parameters for a country and disease.
 *
 * @param country - ISO country code (e.g., 'KE', 'GE')
 * @param disease - Disease or health area name (e.g., 'hypertension', 'tobacco')
 * @param interventionType - Optional intervention type for context
 * @returns AI estimates with sources and confidence levels
 */
export async function fetchAIEstimates(
  country: string,
  disease: string,
  interventionType?: string
): Promise<ActionResult<AIEstimatesResult>> {
  try {
    if (!country || !disease) {
      return {
        success: false,
        error: 'Country and disease are required',
      };
    }

    const result = await apiFetch<AIEstimatesResult>(
      '/api/ai/estimate-parameters',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          country,
          disease,
          interventionType,
        }),
      }
    );

    return {
      success: true,
      data: result,
    };
  } catch (error) {
    console.error('[fetchAIEstimates] Error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch AI estimates',
    };
  }
}
