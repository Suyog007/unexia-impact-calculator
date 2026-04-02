"use server";

import { apiFetch } from "@/lib/api-client";
import type { ActionResult } from "./projects";

export interface SimulationParameters {
  target_population: number;
  baseline_prevalence: number;
  disability_weight: number;
  efficacy: number;
  coverage_rate: number;
  implementation_factor: number;
  horizon_years: number;
  vsly_usd: number;
  adjusted_effect: number;
  utility_gain: number;
}

export interface YearlyImpact {
  year: number;
  cases_prevented: number;
  hly_gained: number;
  cumulative_hly: number;
  ramp_up_factor: number;
}

export interface EvidenceSource {
  source: string;
  finding: string;
  efficacy_estimate: number;
  confidence: string;
}

export interface SimulationResult {
  simulation_id: string;
  project_id: string;
  parameters: SimulationParameters;
  cases_prevented_per_year: number;
  total_hly_gained: number;
  dollar_value: number;
  cost_per_hly: number;
  yearly_impact: YearlyImpact[];
  // Life table enhanced outputs
  near_term_hly: number | null;
  hly_discounted: number | null;
  hly_by_decade: Record<string, number> | null;
  cohort_breakdown: Record<string, number> | null;
  cases_prevented_total: number | null;
  deaths_prevented_total: number | null;
  evidence_summary: string | null;
  evidence_sources: EvidenceSource[] | null;
  data_sources: Record<string, unknown>;
  // Provenance tracking
  field_provenance: Record<string, string> | null;
  field_confidence: Record<string, string> | null;
  field_reasoning: Record<string, string> | null;
  field_sources: Record<string, Array<{
    name: string;
    url: string | null;
    type: string | null;
  }>> | null;
  // Actual estimated values for each field
  field_values: Record<string, number> | null;
  ai_estimation_metadata: {
    model_used?: string;
    timestamp?: string;
    overall_confidence?: string;
    overall_caveats?: string[];
    recommendations?: string[];
    fields_requiring_review?: string[];
    ai_estimated_fields?: string[];
  } | null;
  requires_review: boolean;
  review_flags: string[] | null;
  created_at: string;
  simulation_type: string;
  engine?: 'matrix_exponential' | 'discrete_time' | 'simplified';
}

export interface SimulationRequest {
  efficacy_override?: number;
  coverage_rate_override?: number;
  implementation_factor_override?: number;
  horizon_years_override?: number;
  use_ai_evidence?: boolean;
  save_result?: boolean;
  use_life_table?: boolean;
  use_matrix_engine?: boolean; // Use new matrix exponential engine (default: true when use_life_table is true)
  incidence_rate_override?: number;
  remission_rate_override?: number;
  mortality_rr_override?: number;
}

export async function runSimulation(
  projectId: string,
  options: SimulationRequest = {}
): Promise<ActionResult<SimulationResult>> {
  try {
    const response = await apiFetch<SimulationResult>(
      `/simulation/${projectId}/simulate`,
      {
        method: "POST",
        body: JSON.stringify({
          save_result: true,
          ...options,
        }),
      }
    );
    return { success: true, data: response };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to run simulation",
    };
  }
}

export async function getLatestSimulation(
  projectId: string
): Promise<ActionResult<SimulationResult>> {
  try {
    const response = await apiFetch<SimulationResult>(
      `/simulation/${projectId}/latest`,
      {
        method: "GET",
      }
    );
    return { success: true, data: response };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "No simulation results found",
    };
  }
}
