import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { Prisma } from '@/generated/prisma';
import { getProjectData } from '@/lib/services/data-service';
import { calculateImpact, ImpactCalculationInput } from '@/lib/services/impact-calculator';
import { runSimpleSimulation, type SimpleSimulationInput } from '@/lib/services/life-table-engine';
import {
  runComparativeSimulation,
  type ComparativeSimulationInput,
  type InterventionTarget,
} from '@/lib/services/life-table-engine/index';
import { searchEvidence } from '@/lib/services/ai-evidence';
import { v4 as uuidv4 } from 'uuid';

type RouteParams = { params: Promise<{ projectId: string }> };

interface SimulationRequest {
  efficacy_override?: number | null;
  coverage_rate_override?: number | null;
  implementation_factor_override?: number | null;
  horizon_years_override?: number | null;
  use_ai_evidence?: boolean;
  save_result?: boolean;
  use_life_table?: boolean; // Enable life table engine (default: false for backward compatibility)
  use_matrix_engine?: boolean; // Enable new matrix exponential engine (default: true when use_life_table is true)
  incidence_rate_override?: number | null;
  remission_rate_override?: number | null;
  mortality_rr_override?: number | null;
}

function safeInt(value: string | null | undefined, defaultValue: number): number {
  if (!value || value === '') return defaultValue;
  const parsed = parseInt(value, 10);
  return isNaN(parsed) ? defaultValue : parsed;
}

function safeFloat(value: string | null | undefined, defaultValue: number): number {
  if (!value || value === '') return defaultValue;
  const parsed = parseFloat(value);
  return isNaN(parsed) ? defaultValue : parsed;
}

export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    const { projectId } = await params;
    const body = (await request.json()) as SimulationRequest;

    // Get the project
    const project = await prisma.project.findUnique({
      where: { id: projectId },
    });

    if (!project) {
      return NextResponse.json(
        { error: `Project ${projectId} not found` },
        { status: 404 }
      );
    }

    // Map new schema fields to calculation inputs
    const disease = project.healthArea || 'tobacco';

    // Parse numeric fields from strings
    const popSize = safeInt(project.popSize, 100000);
    const popReached = safeInt(project.popReached, 0);
    const budget = safeFloat(project.totalBudget, 1000000);
    const horizon = safeInt(project.horizon, 100);

    // Calculate coverage rate from pop_reached / pop_size
    let calculatedCoverage = 0.6;
    if (popSize > 0 && popReached > 0) {
      calculatedCoverage = Math.min(popReached / popSize, 1.0);
    }

    // Get effect_size from project if available, convert from percentage
    let projectEfficacy: number | null = null;
    if (project.effectSize) {
      const effectPct = safeFloat(project.effectSize, 0);
      if (effectPct > 0) {
        projectEfficacy = effectPct > 1 ? effectPct / 100.0 : effectPct;
      }
    }

    // Get disability_weight from project if available
    let projectDw: number | null = null;
    if (project.disabilityWeight) {
      projectDw = safeFloat(project.disabilityWeight, 0);
    }

    // Log section 1
    console.log('='.repeat(80));
    console.log('VALIDATION REPORT - IMPACT CALCULATION');
    console.log('='.repeat(80));
    console.log('');
    console.log('SECTION 1: USER INPUT DATA (from project form)');
    console.log('-'.repeat(50));
    console.log(`  Project Name: ${project.projectName}`);
    console.log(`  Country: ${project.country}`);
    console.log(`  Health Area (Disease): ${disease}`);
    console.log(`  Intervention Type: ${project.interventionType}`);
    console.log(`  Target Population Size: ${popSize.toLocaleString()}`);
    console.log(`  Population Reached: ${popReached.toLocaleString()}`);
    console.log(`  Total Budget (USD): $${budget.toLocaleString()}`);
    console.log(`  Time Horizon (years): ${horizon}`);
    console.log(`  User Effect Size (from form): ${project.effectSize}%`);
    console.log(`  User Disability Weight (from form): ${project.disabilityWeight}`);
    console.log(`  Calculated Coverage Rate: ${(calculatedCoverage * 100).toFixed(2)}%`);
    console.log('');

    // Fetch baseline data (AI estimates disease parameters for any country)
    const projectData = await getProjectData(
      project.country,
      disease,
      popSize,
      project.description ?? undefined
    );

    // Log section 2
    console.log('SECTION 2: AI BASELINE DATA ESTIMATION');
    console.log('-'.repeat(50));
    const baseline = projectData.baseline;
    console.log(`  Country: ${baseline.country}`);
    console.log(`  Disease: ${baseline.disease}`);
    console.log(`  Data Source: ${baseline.dataSource}`);
    console.log('');
    console.log('  AI-Estimated Parameters:');
    console.log(`    baseline_prevalence: ${baseline.baselinePrevalence.toFixed(4)} (${(baseline.baselinePrevalence * 100).toFixed(2)}%)`);
    console.log(`    disability_weight: ${baseline.disabilityWeight.toFixed(4)}`);
    console.log(`    vsly_usd: $${baseline.vslyUsd.toLocaleString()}`);
    console.log(`    average_years_with_disease: ${baseline.averageYearsWithDisease.toFixed(1)} years`);
    console.log(`    incidence_rate: ${baseline.incidenceRate?.toFixed(4) ?? 'N/A'}`);
    console.log(`    remission_rate: ${baseline.remissionRate?.toFixed(4) ?? 'N/A'}`);
    console.log(`    mortality_relative_risk: ${baseline.mortalityRelativeRisk?.toFixed(2) ?? 'N/A'}`);
    console.log(`    default_efficacy: ${(baseline.defaultEfficacy * 100).toFixed(2)}%`);
    console.log('');
    console.log('  Confidence Levels:');
    if (baseline.fieldConfidence) {
      for (const [field, confidence] of Object.entries(baseline.fieldConfidence)) {
        console.log(`    ${field}: ${confidence}`);
      }
    }
    console.log('');
    console.log(`  Requires Review: ${baseline.requiresReview}`);
    console.log(`  Review Flags: ${baseline.reviewFlags?.join(', ') ?? 'None'}`);
    console.log('');

    // Log section 3
    console.log('SECTION 3: EFFICACY DETERMINATION');
    console.log('-'.repeat(50));
    console.log('  Priority: request override > AI evidence > user effect_size > default');
    console.log('');

    // Determine efficacy
    let efficacy: number | null = body.efficacy_override ?? null;
    let evidenceSummary: string | null = null;
    let evidenceSources: Array<{
      source: string;
      finding: string;
      efficacy_estimate: number;
      confidence: string;
    }> | null = null;
    let efficacySource: string | null = null;

    if (efficacy !== null) {
      efficacySource = 'request_override';
      console.log(`  Using REQUEST OVERRIDE efficacy: ${(efficacy * 100).toFixed(2)}%`);
    }

    if (efficacy === null) {
      // Try AI evidence search if enabled and no project efficacy specified
      const useAiEvidence = body.use_ai_evidence !== false;
      if (useAiEvidence && (projectEfficacy === null || projectEfficacy === 0)) {
        console.log('  Attempting AI EVIDENCE SEARCH...');
        try {
          const evidenceResult = await searchEvidence(
            project.interventionType || 'health intervention',
            disease,
            project.country,
            project.description ?? undefined
          );

          efficacy = evidenceResult.efficacyEstimate;
          evidenceSummary = evidenceResult.summary;
          evidenceSources = evidenceResult.sources.map((src) => ({
            source: src.source,
            finding: src.finding,
            efficacy_estimate: src.efficacyContribution,
            confidence: evidenceResult.confidence,
          }));
          efficacySource = 'ai_evidence';

          console.log('  AI Evidence Search SUCCESS');
          console.log(`    Efficacy Estimate: ${(efficacy * 100).toFixed(2)}%`);
          console.log(`    Confidence: ${evidenceResult.confidence}`);
          console.log(`    Summary: ${evidenceSummary}`);
        } catch (e) {
          console.warn(`  AI evidence search FAILED: ${e}`);
          efficacy = null;
        }
      }

      // If AI search didn't provide efficacy, check project effect_size
      if (efficacy === null && projectEfficacy !== null && projectEfficacy > 0) {
        efficacy = projectEfficacy;
        efficacySource = 'user_input';
        evidenceSummary = `Using project-specified effect size of ${(efficacy * 100).toFixed(1)}% for ${project.interventionType || 'intervention'} targeting ${disease}.`;
        console.log(`  Using USER INPUT effect_size: ${(efficacy * 100).toFixed(2)}%`);
      }

      // If still no efficacy, use default from baseline data
      if (efficacy === null) {
        efficacy = baseline.defaultEfficacy;
        efficacySource = 'default';
        evidenceSummary = `Using default efficacy estimate of ${(efficacy * 100).toFixed(0)}% for ${project.interventionType || 'intervention'} targeting ${disease}. This is a conservative estimate based on literature review.`;
        console.log(`  Using DEFAULT efficacy: ${(efficacy * 100).toFixed(2)}%`);
      }
    }

    console.log('');
    console.log(`  FINAL EFFICACY: ${efficacy.toFixed(4)} (${(efficacy * 100).toFixed(2)}%)`);
    console.log(`  SOURCE: ${efficacySource}`);
    console.log('');

    // Apply overrides
    const coverageRate = body.coverage_rate_override ?? calculatedCoverage;
    const implementationFactor = body.implementation_factor_override ?? 0.85;
    const horizonYears = body.horizon_years_override ?? horizon;

    // Use project disability_weight if provided
    const disabilityWeight = projectDw && projectDw > 0 ? projectDw : baseline.disabilityWeight;

    // Log section 4
    console.log('SECTION 4: CALCULATION PARAMETERS (Final Values Used)');
    console.log('-'.repeat(50));
    console.log(`  target_population: ${popSize.toLocaleString()}`);
    console.log(`  baseline_prevalence: ${baseline.baselinePrevalence.toFixed(4)}`);
    console.log(`  disability_weight: ${disabilityWeight.toFixed(4)}`);
    console.log(`  average_years_with_disease: ${baseline.averageYearsWithDisease.toFixed(1)}`);
    console.log(`  efficacy: ${efficacy.toFixed(4)}`);
    console.log(`  coverage_rate: ${coverageRate.toFixed(4)}`);
    console.log(`  implementation_factor: ${implementationFactor.toFixed(4)}`);
    console.log(`  budget_usd: $${budget.toLocaleString()}`);
    console.log(`  vsly_usd: $${baseline.vslyUsd.toLocaleString()}`);
    console.log(`  horizon_years: ${horizonYears}`);
    console.log('');

    // Prepare calculation input
    const calcInput: ImpactCalculationInput = {
      targetPopulation: popSize,
      baselinePrevalence: baseline.baselinePrevalence,
      disabilityWeight,
      averageYearsWithDisease: baseline.averageYearsWithDisease,
      efficacy,
      coverageRate,
      implementationFactor,
      budgetUsd: budget,
      vslyUsd: baseline.vslyUsd,
      horizonYears,
    };

    // Determine target parameter from project
    const targetParam = (project.paramChanged || 'incidence') as 'incidence' | 'mortality' | 'remission' | 'disability';

    // Get life table parameters (from project or AI baseline)
    const incidenceRate = body.incidence_rate_override ??
      (safeFloat(project.incidenceRate, 0) || (baseline.incidenceRate ?? 0.01));
    const remissionRate = body.remission_rate_override ??
      (safeFloat(project.remissionRate, 0) || (baseline.remissionRate ?? 0.0));
    const mortalityRR = body.mortality_rr_override ??
      (safeFloat(project.mortalityRelativeRisk, 0) || (baseline.mortalityRelativeRisk ?? 1.5));
    const ageMin = safeInt(project.ageMin, 0);
    const ageMax = safeInt(project.ageMax, 99);
    const discountRate = safeFloat(project.discountRate, 0) / 100; // Convert from percentage

    // Run calculation - use life table engine if enabled
    let result;
    let lifeTableResult = null;
    const useMatrixEngine = body.use_matrix_engine !== false; // Default to true for new engine

    if (body.use_life_table === true) {
      console.log('');
      console.log('USING LIFE TABLE ENGINE');
      console.log('-'.repeat(50));

      if (useMatrixEngine) {
        // Use new matrix exponential engine
        console.log('  Engine: Matrix Exponential (new)');

        const matrixInput: ComparativeSimulationInput = {
          baseline: {
            scenarioId: `${projectId}-baseline`,
            country: project.country,
            targetPopulation: popSize,
            prevalence: baseline.baselinePrevalence,
            ageMin,
            ageMax,
            incidenceRate,
            remissionRate,
            mortalityRelativeRisk: mortalityRR,
            disabilityWeight,
            horizonYears,
            discountRate,
            includeBirths: false,
          },
          intervention: {
            targetParameter: targetParam as InterventionTarget,
            efficacy,
            coverageRate,
            implementationFactor,
            onsetYear: safeInt(project.effectOnset, 1),
            rampUpYears: 3,
          },
          budgetUsd: budget,
          vslyUsd: baseline.vslyUsd,
        };

        lifeTableResult = runComparativeSimulation(matrixInput);

        // Map matrix engine result to compatible format
        result = {
          targetPopulation: popSize,
          baselinePrevalence: baseline.baselinePrevalence,
          disabilityWeight,
          efficacy,
          coverageRate,
          implementationFactor,
          horizonYears,
          vslyUsd: baseline.vslyUsd,
          adjustedEffect: efficacy * coverageRate * implementationFactor,
          utilityGain: 1 - disabilityWeight,
          casesPreventedPerYear: lifeTableResult.casesPreventedPerYear,
          totalHlyGained: lifeTableResult.totalHlyGained,
          dollarValue: lifeTableResult.dollarValue,
          costPerHly: lifeTableResult.costPerHly,
          yearlyResults: lifeTableResult.yearlyResults.map(yr => ({
            year: yr.year,
            casesPrevented: yr.hlyGained / (1 - disabilityWeight) / Math.max(1, baseline.averageYearsWithDisease),
            hlyGained: yr.hlyGained,
            cumulativeHly: yr.cumulativeHlyGained,
            rampUpFactor: yr.rampUpFactor,
          })),
        };

        console.log(`  Life Table HLY Gained: ${lifeTableResult.totalHlyGained.toLocaleString()}`);
        console.log(`  Near-term (10yr) HLY: ${lifeTableResult.nearTermHly.toLocaleString()}`);
        console.log(`  Discounted HLY: ${lifeTableResult.hlyDiscounted.toLocaleString()}`);
        console.log(`  Deaths Prevented: ${lifeTableResult.deathsPreventedTotal.toLocaleString()}`);
        console.log('');
      } else {
        // Use legacy discrete-time engine
        console.log('  Engine: Discrete-time (legacy)');

        const lifeTableInput: SimpleSimulationInput = {
          country: project.country,
          targetPopulation: popSize,
          prevalence: baseline.baselinePrevalence,
          incidenceRate,
          remissionRate,
          mortalityRelativeRisk: mortalityRR,
          disabilityWeight,
          efficacy,
          coverageRate,
          implementationFactor,
          targetParameter: targetParam,
          horizonYears,
          discountRate,
          ageMin,
          ageMax,
          onsetYear: safeInt(project.effectOnset, 1),
          rampUpYears: 3,
          budgetUsd: budget,
          vslyUsd: baseline.vslyUsd,
        };

        lifeTableResult = runSimpleSimulation(lifeTableInput);

        // Map life table result to compatible format
        result = {
          targetPopulation: popSize,
          baselinePrevalence: baseline.baselinePrevalence,
          disabilityWeight,
          efficacy,
          coverageRate,
          implementationFactor,
          horizonYears,
          vslyUsd: baseline.vslyUsd,
          adjustedEffect: efficacy * coverageRate * implementationFactor,
          utilityGain: 1 - disabilityWeight,
          casesPreventedPerYear: lifeTableResult.casesPreventedPerYear,
          totalHlyGained: lifeTableResult.totalHlyGained,
          dollarValue: lifeTableResult.dollarValue,
          costPerHly: lifeTableResult.costPerHly,
          yearlyResults: lifeTableResult.yearlyResults.map(yr => ({
            year: yr.year,
            casesPrevented: yr.hlyGained / (1 - disabilityWeight) / Math.max(1, baseline.averageYearsWithDisease),
            hlyGained: yr.hlyGained,
            cumulativeHly: yr.cumulativeHlyGained,
            rampUpFactor: yr.rampUpFactor,
          })),
        };

        console.log(`  Life Table HLY Gained: ${lifeTableResult.totalHlyGained.toLocaleString()}`);
        console.log(`  Near-term (10yr) HLY: ${lifeTableResult.nearTermHly.toLocaleString()}`);
        console.log(`  Discounted HLY: ${lifeTableResult.hlyDiscounted.toLocaleString()}`);
        console.log('');
      }
    } else {
      // Use simplified calculator (backward compatibility)
      result = calculateImpact(calcInput);
    }

    // Log section 5
    console.log('SECTION 5: STEP-BY-STEP CALCULATIONS');
    console.log('-'.repeat(50));
    console.log('');
    console.log('  Step 1: Adjusted Effect (Population-level)');
    console.log('    Formula: adjusted_effect = efficacy × coverage_rate × implementation_factor');
    console.log(`    adjusted_effect = ${efficacy.toFixed(4)} × ${coverageRate.toFixed(4)} × ${implementationFactor.toFixed(4)}`);
    console.log(`    adjusted_effect = ${result.adjustedEffect.toFixed(6)}`);
    console.log('');
    console.log('  Step 2: Cases Prevented Per Year');
    console.log('    Formula: cases_prevented = target_population × baseline_prevalence × adjusted_effect');
    console.log(`    cases_prevented = ${popSize.toLocaleString()} × ${baseline.baselinePrevalence.toFixed(4)} × ${result.adjustedEffect.toFixed(6)}`);
    console.log(`    cases_prevented = ${result.casesPreventedPerYear.toLocaleString(undefined, { maximumFractionDigits: 2 })}`);
    console.log('');
    console.log('  Step 3: Utility Gain (HLY per case)');
    console.log('    Formula: utility_gain = 1 - disability_weight');
    console.log(`    utility_gain = 1 - ${disabilityWeight.toFixed(4)}`);
    console.log(`    utility_gain = ${result.utilityGain.toFixed(4)}`);
    console.log('');
    const hlyPerCase = baseline.averageYearsWithDisease * result.utilityGain;
    console.log('  Step 4: HLY Per Case Prevented');
    console.log('    Formula: hly_per_case = average_years_with_disease × utility_gain');
    console.log(`    hly_per_case = ${baseline.averageYearsWithDisease.toFixed(1)} × ${result.utilityGain.toFixed(4)}`);
    console.log(`    hly_per_case = ${hlyPerCase.toFixed(4)}`);
    console.log('');
    console.log('  Step 5: Total HLY (with ramp-up over horizon)');
    console.log('    Formula: total_hly = Σ(cases_prevented × ramp_up_factor × hly_per_case) for each year');
    console.log('    Ramp-up: Year 0=0%, Year 1=33%, Year 2=67%, Year 3+=100%');
    console.log(`    Horizon: ${horizonYears} years`);
    console.log(`    total_hly = ${result.totalHlyGained.toLocaleString(undefined, { maximumFractionDigits: 2 })}`);
    console.log('');
    console.log('  Step 6: Dollar Value');
    console.log('    Formula: dollar_value = total_hly × vsly_usd');
    console.log(`    dollar_value = ${result.totalHlyGained.toLocaleString(undefined, { maximumFractionDigits: 2 })} × $${baseline.vslyUsd.toLocaleString()}`);
    console.log(`    dollar_value = $${result.dollarValue.toLocaleString(undefined, { maximumFractionDigits: 2 })}`);
    console.log('');
    console.log('  Step 7: Cost Per HLY');
    console.log('    Formula: cost_per_hly = budget_usd / total_hly');
    console.log(`    cost_per_hly = $${budget.toLocaleString()} / ${result.totalHlyGained.toLocaleString(undefined, { maximumFractionDigits: 2 })}`);
    console.log(`    cost_per_hly = $${result.costPerHly.toLocaleString(undefined, { maximumFractionDigits: 2 })}`);
    console.log('');

    // Log section 6
    console.log('SECTION 6: FINAL RESULTS');
    console.log('-'.repeat(50));
    console.log(`  Total Healthy Life Years (HLY) Gained: ${result.totalHlyGained.toLocaleString(undefined, { maximumFractionDigits: 2 })}`);
    console.log(`  Monetized Value (USD): $${result.dollarValue.toLocaleString(undefined, { maximumFractionDigits: 2 })}`);
    console.log(`  Cost Per HLY: $${result.costPerHly.toLocaleString(undefined, { maximumFractionDigits: 2 })}`);
    console.log(`  Cases Prevented Per Year: ${result.casesPreventedPerYear.toLocaleString(undefined, { maximumFractionDigits: 2 })}`);
    console.log('');
    console.log('='.repeat(80));
    console.log('END OF VALIDATION REPORT');
    console.log('='.repeat(80));

    // Extract provenance information
    const fieldProvenance = { ...(baseline.fieldProvenance ?? {}) };
    const fieldConfidence = { ...(baseline.fieldConfidence ?? {}) };
    const fieldReasoning = { ...(baseline.fieldReasoning ?? {}) };
    const fieldSources = { ...(baseline.fieldSources ?? {}) };
    const reviewFlags = [...(baseline.reviewFlags ?? [])];

    // Remove default_efficacy from provenance
    delete fieldProvenance['defaultEfficacy'];
    delete fieldConfidence['defaultEfficacy'];
    delete fieldReasoning['defaultEfficacy'];
    delete fieldSources['defaultEfficacy'];
    const defaultEfficacyIndex = reviewFlags.indexOf('defaultEfficacy');
    if (defaultEfficacyIndex > -1) reviewFlags.splice(defaultEfficacyIndex, 1);

    // Track efficacy provenance
    let efficacyConfidence = 'medium';
    let efficacyReasoning = evidenceSummary || `Using default efficacy of ${(efficacy * 100).toFixed(1)}%`;

    if (body.efficacy_override !== null && body.efficacy_override !== undefined) {
      fieldProvenance['efficacy'] = 'user_override';
      efficacyConfidence = 'high';
      efficacyReasoning = `User-specified efficacy override of ${(efficacy * 100).toFixed(1)}%`;
    } else if (evidenceSources && evidenceSources.length > 0) {
      fieldProvenance['efficacy'] = 'ai_evidence';
      efficacyConfidence = evidenceSources[0]?.confidence ?? 'medium';
    } else if (projectEfficacy !== null && projectEfficacy > 0) {
      fieldProvenance['efficacy'] = 'user_input';
      efficacyConfidence = 'high';
      efficacyReasoning = `User-specified effect size of ${(efficacy * 100).toFixed(1)}% from project form`;
    } else {
      fieldProvenance['efficacy'] = 'default';
    }

    fieldConfidence['efficacy'] = efficacyConfidence;
    fieldReasoning['efficacy'] = efficacyReasoning;

    // Build field_values - use camelCase keys to match fieldProvenance keys
    const fieldValues: Record<string, number> = {
      baselinePrevalence: baseline.baselinePrevalence,
      disabilityWeight: disabilityWeight,
      vslyUsd: baseline.vslyUsd,
      averageYearsWithDisease: baseline.averageYearsWithDisease,
      efficacy,
    };
    if (baseline.incidenceRate != null) fieldValues['incidenceRate'] = baseline.incidenceRate;
    if (baseline.remissionRate != null) fieldValues['remissionRate'] = baseline.remissionRate;
    if (baseline.mortalityRelativeRisk != null) fieldValues['mortalityRelativeRisk'] = baseline.mortalityRelativeRisk;

    // Save simulation result if requested
    let simulationId = uuidv4();
    if (body.save_result !== false) {
      const simResult = await prisma.simulationResult.create({
        data: {
          id: simulationId,
          projectId,
          baselinePrevalence: result.baselinePrevalence,
          disabilityWeight: result.disabilityWeight,
          efficacy: result.efficacy,
          vslyUsd: result.vslyUsd,
          coverageRate: result.coverageRate,
          implementationFactor: result.implementationFactor,
          adjustedEffect: result.adjustedEffect,
          casesPreventedPerYear: result.casesPreventedPerYear,
          totalHlyGained: result.totalHlyGained,
          dollarValue: result.dollarValue,
          costPerHly: result.costPerHly,
          // Life table enhanced results
          hlyByDecade: lifeTableResult?.hlyByDecade as Prisma.InputJsonValue ?? null,
          hlyDiscounted: lifeTableResult?.hlyDiscounted ?? null,
          cohortBreakdown: lifeTableResult?.cohortBreakdown as Prisma.InputJsonValue ?? null,
          nearTermHly: lifeTableResult?.nearTermHly ?? null,
          dataSources: projectData.dataQuality as Prisma.InputJsonValue,
          evidenceSummary,
          evidenceSources: evidenceSources as Prisma.InputJsonValue,
          fieldProvenance: fieldProvenance as Prisma.InputJsonValue,
          fieldConfidence: fieldConfidence as Prisma.InputJsonValue,
          fieldReasoning: fieldReasoning as Prisma.InputJsonValue,
          fieldSources: fieldSources as Prisma.InputJsonValue,
          fieldValues: fieldValues as Prisma.InputJsonValue,
          aiEstimationMetadata: baseline.aiEstimationMetadata as Prisma.InputJsonValue,
          requiresReview: baseline.requiresReview,
          reviewFlags: reviewFlags as Prisma.InputJsonValue,
          simulationType: body.use_life_table
            ? (useMatrixEngine ? 'life_table_matrix' : 'life_table_discrete')
            : 'prospective',
        },
      });
      simulationId = simResult.id;
      console.log(`Saved simulation result: ${simulationId}`);
    }

    // Build yearly impact breakdown (first 10 years + every 10th year after)
    const yearlyImpact = result.yearlyResults
      .filter((yr) => yr.year < 10 || yr.year % 10 === 0)
      .map((yr) => ({
        year: yr.year,
        cases_prevented: yr.casesPrevented,
        hly_gained: yr.hlyGained,
        cumulative_hly: yr.cumulativeHly,
        ramp_up_factor: yr.rampUpFactor,
      }));

    // Build response
    const response: Record<string, unknown> = {
      simulation_id: simulationId,
      project_id: projectId,
      parameters: {
        target_population: result.targetPopulation,
        baseline_prevalence: result.baselinePrevalence,
        disability_weight: result.disabilityWeight,
        efficacy: result.efficacy,
        coverage_rate: result.coverageRate,
        implementation_factor: result.implementationFactor,
        horizon_years: result.horizonYears,
        vsly_usd: result.vslyUsd,
        adjusted_effect: result.adjustedEffect,
        utility_gain: result.utilityGain,
        // Life table specific parameters
        incidence_rate: incidenceRate,
        remission_rate: remissionRate,
        mortality_relative_risk: mortalityRR,
      },
      cases_prevented_per_year: result.casesPreventedPerYear,
      total_hly_gained: result.totalHlyGained,
      dollar_value: result.dollarValue,
      cost_per_hly: result.costPerHly,
      yearly_impact: yearlyImpact,
      // Life table enhanced outputs
      near_term_hly: lifeTableResult?.nearTermHly ?? null,
      hly_discounted: lifeTableResult?.hlyDiscounted ?? null,
      hly_by_decade: lifeTableResult?.hlyByDecade ?? null,
      cohort_breakdown: lifeTableResult?.cohortBreakdown ?? null,
      cases_prevented_total: lifeTableResult?.casesPreventedTotal ?? null,
      deaths_prevented_total: lifeTableResult?.deathsPreventedTotal ?? null,
      evidence_summary: evidenceSummary,
      evidence_sources: evidenceSources,
      data_sources: projectData.dataQuality,
      field_provenance: fieldProvenance,
      field_confidence: fieldConfidence,
      field_reasoning: fieldReasoning,
      field_sources: fieldSources,
      field_values: fieldValues,
      ai_estimation_metadata: baseline.aiEstimationMetadata,
      requires_review: baseline.requiresReview,
      review_flags: reviewFlags,
      created_at: new Date().toISOString(),
      simulation_type: body.use_life_table ? 'life_table' : 'prospective',
      engine: body.use_life_table
        ? (useMatrixEngine ? 'matrix_exponential' : 'discrete_time')
        : 'simplified',
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error('Simulation failed:', error);
    return NextResponse.json(
      { error: `Simulation failed: ${error instanceof Error ? error.message : String(error)}` },
      { status: 500 }
    );
  }
}
