import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

type RouteParams = { params: Promise<{ projectId: string }> };

export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const { projectId } = await params;

    // Query for the most recent simulation result for this project
    const simResult = await prisma.simulationResult.findFirst({
      where: { projectId },
      orderBy: { createdAt: 'desc' },
    });

    if (!simResult) {
      return NextResponse.json(
        { error: `No simulation results found for project ${projectId}` },
        { status: 404 }
      );
    }

    // Build response
    const response = {
      simulation_id: simResult.id,
      project_id: simResult.projectId,
      parameters: {
        target_population: Math.round(simResult.baselinePrevalence * 100000),
        baseline_prevalence: simResult.baselinePrevalence,
        disability_weight: simResult.disabilityWeight,
        efficacy: simResult.efficacy,
        coverage_rate: simResult.coverageRate,
        implementation_factor: simResult.implementationFactor,
        horizon_years: 100,
        vsly_usd: simResult.vslyUsd,
        adjusted_effect: simResult.adjustedEffect,
        utility_gain: 1.0 - simResult.disabilityWeight,
      },
      cases_prevented_per_year: simResult.casesPreventedPerYear,
      total_hly_gained: simResult.totalHlyGained,
      dollar_value: simResult.dollarValue,
      cost_per_hly: simResult.costPerHly,
      yearly_impact: [],
      evidence_summary: simResult.evidenceSummary,
      evidence_sources: simResult.evidenceSources,
      data_sources: simResult.dataSources || {},
      field_provenance: simResult.fieldProvenance,
      field_confidence: simResult.fieldConfidence,
      field_reasoning: simResult.fieldReasoning,
      field_sources: simResult.fieldSources,
      field_values: simResult.fieldValues,
      ai_estimation_metadata: simResult.aiEstimationMetadata,
      requires_review: simResult.requiresReview,
      review_flags: simResult.reviewFlags,
      created_at: simResult.createdAt.toISOString(),
      simulation_type: simResult.simulationType || 'prospective',
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error('Failed to get latest simulation:', error);
    return NextResponse.json(
      { error: `Failed to get simulation: ${error instanceof Error ? error.message : String(error)}` },
      { status: 500 }
    );
  }
}
