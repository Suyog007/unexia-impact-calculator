/**
 * AI Parameter Estimation API
 *
 * Estimates epidemiological parameters for the life table model
 * using AI-powered analysis of global health data sources.
 */

import { NextRequest, NextResponse } from 'next/server';
import { estimateBaselineData } from '@/lib/services/ai-baseline';

export const dynamic = 'force-dynamic';

interface EstimateRequest {
  country: string;
  disease: string;
  interventionType?: string;
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as EstimateRequest;
    const { country, disease, interventionType } = body;

    if (!country || !disease) {
      return NextResponse.json(
        { error: 'country and disease are required' },
        { status: 400 }
      );
    }

    console.log(`[AI Estimate] Fetching parameters for ${country}/${disease}`);

    const result = await estimateBaselineData(country, disease, {
      interventionType,
    });

    // Transform to UI-friendly format
    const response = {
      incidenceRate: {
        value: result.incidenceRate.value,
        confidence: result.incidenceRate.confidence,
        sources: result.incidenceRate.sources,
        reasoning: result.incidenceRate.reasoning,
        provenance: 'ai_estimated',
      },
      remissionRate: {
        value: result.remissionRate.value,
        confidence: result.remissionRate.confidence,
        sources: result.remissionRate.sources,
        reasoning: result.remissionRate.reasoning,
        provenance: 'ai_estimated',
      },
      mortalityRelativeRisk: {
        value: result.mortalityRelativeRisk.value,
        confidence: result.mortalityRelativeRisk.confidence,
        sources: result.mortalityRelativeRisk.sources,
        reasoning: result.mortalityRelativeRisk.reasoning,
        provenance: 'ai_estimated',
      },
      disabilityWeight: {
        value: result.disabilityWeight.value,
        confidence: result.disabilityWeight.confidence,
        sources: result.disabilityWeight.sources,
        reasoning: result.disabilityWeight.reasoning,
        provenance: 'ai_estimated',
      },
      baselinePrevalence: {
        value: result.baselinePrevalence.value,
        confidence: result.baselinePrevalence.confidence,
        sources: result.baselinePrevalence.sources,
        reasoning: result.baselinePrevalence.reasoning,
        provenance: 'ai_estimated',
      },
      averageYearsWithDisease: {
        value: result.averageYearsWithDisease.value,
        confidence: result.averageYearsWithDisease.confidence,
        sources: result.averageYearsWithDisease.sources,
        reasoning: result.averageYearsWithDisease.reasoning,
        provenance: 'ai_estimated',
      },
      vslyUsd: {
        value: result.vslyUsd.value,
        confidence: result.vslyUsd.confidence,
        sources: result.vslyUsd.sources,
        reasoning: result.vslyUsd.reasoning,
        provenance: 'ai_estimated',
      },
      timestamp: result.timestamp,
      modelUsed: result.modelUsed,
      overallConfidence: result.overallConfidence,
      overallCaveats: result.overallCaveats,
      recommendations: result.recommendations,
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error('[AI Estimate] Error:', error);
    return NextResponse.json(
      { error: 'Failed to estimate parameters' },
      { status: 500 }
    );
  }
}
