import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { Project } from '@/generated/prisma';

// Convert Prisma Project to API response format (snake_case)
function toApiResponse(project: Project) {
  return {
    id: project.id,
    status: project.status,
    created_at: project.createdAt.toISOString(),
    updated_at: project.updatedAt.toISOString(),
    project_name: project.projectName,
    project_id_custom: project.projectIdCustom,
    org: project.org,
    country: project.country,
    region: project.region,
    funder: project.funder,
    lead_agency: project.leadAgency,
    description: project.description,
    health_area: project.healthArea,
    impl_tier: project.implTier,
    pop_size: project.popSize,
    pop_reached: project.popReached,
    age_min: project.ageMin,
    age_max: project.ageMax,
    sex_disag: project.sexDisag,
    prevalence: project.prevalence,
    prev_source: project.prevSource,
    prev_year: project.prevYear,
    pop_desc: project.popDesc,
    intervention_type: project.interventionType,
    who_class: project.whoClass,
    interventions: project.interventions,
    mechanism: project.mechanism,
    param_changed: project.paramChanged,
    effect_size: project.effectSize,
    effect_onset: project.effectOnset,
    effect_duration: project.effectDuration,
    evidence_quality: project.evidenceQuality,
    disability_weight: project.disabilityWeight,
    gbd_cause: project.gbdCause,
    vsly_source: project.vslySource,
    life_table_source: project.lifeTableSource,
    evidence_rows: project.evidenceRows,
    start_date: project.startDate,
    end_date: project.endDate,
    horizon: project.horizon,
    discount_rate: project.discountRate,
    age_weighting: project.ageWeighting,
    total_budget: project.totalBudget,
    currency: project.currency,
    grant_amount: project.grantAmount,
    budget_rows: project.budgetRows,
    milestone_rows: project.milestoneRows,
    model_notes: project.modelNotes,
    oracle_data_sources: project.oracleDataSources,
    indicator_rows: project.indicatorRows,
    reporting_freq: project.reportingFreq,
    verifier: project.verifier,
  };
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const pageSize = parseInt(searchParams.get('page_size') || '100', 10);
    const page = parseInt(searchParams.get('page') || '1', 10);

    const [projects, total] = await Promise.all([
      prisma.project.findMany({
        orderBy: { createdAt: 'desc' },
        take: pageSize,
        skip: (page - 1) * pageSize,
      }),
      prisma.project.count(),
    ]);

    // Return in the expected format
    return NextResponse.json({
      projects: projects.map(toApiResponse),
      total,
      page,
      page_size: pageSize,
    });
  } catch (error) {
    console.error('Failed to fetch projects:', error);
    return NextResponse.json(
      { error: 'Failed to fetch projects' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const project = await prisma.project.create({
      data: {
        projectName: body.project_name || body.projectName,
        projectIdCustom: body.project_id_custom || body.projectIdCustom,
        org: body.org,
        country: body.country,
        region: body.region,
        funder: body.funder,
        leadAgency: body.lead_agency || body.leadAgency,
        description: body.description,
        healthArea: body.health_area || body.healthArea,
        implTier: body.impl_tier || body.implTier,
        popSize: body.pop_size || body.popSize,
        popReached: body.pop_reached || body.popReached,
        ageMin: body.age_min || body.ageMin,
        ageMax: body.age_max || body.ageMax,
        sexDisag: body.sex_disag || body.sexDisag,
        prevalence: body.prevalence,
        prevSource: body.prev_source || body.prevSource,
        prevYear: body.prev_year || body.prevYear,
        popDesc: body.pop_desc || body.popDesc,
        interventionType: body.intervention_type || body.interventionType,
        whoClass: body.who_class || body.whoClass,
        interventions: body.interventions,
        mechanism: body.mechanism,
        paramChanged: body.param_changed || body.paramChanged,
        effectSize: body.effect_size || body.effectSize,
        effectOnset: body.effect_onset || body.effectOnset,
        effectDuration: body.effect_duration || body.effectDuration,
        evidenceQuality: body.evidence_quality || body.evidenceQuality,
        disabilityWeight: body.disability_weight || body.disabilityWeight,
        gbdCause: body.gbd_cause || body.gbdCause,
        vslySource: body.vsly_source || body.vslySource,
        lifeTableSource: body.life_table_source || body.lifeTableSource,
        evidenceRows: body.evidence_rows || body.evidenceRows,
        startDate: body.start_date || body.startDate,
        endDate: body.end_date || body.endDate,
        horizon: body.horizon,
        discountRate: body.discount_rate || body.discountRate,
        ageWeighting: body.age_weighting || body.ageWeighting,
        totalBudget: body.total_budget || body.totalBudget,
        currency: body.currency,
        grantAmount: body.grant_amount || body.grantAmount,
        budgetRows: body.budget_rows || body.budgetRows,
        milestoneRows: body.milestone_rows || body.milestoneRows,
        modelNotes: body.model_notes || body.modelNotes,
        oracleDataSources: body.oracle_data_sources || body.oracleDataSources,
        indicatorRows: body.indicator_rows || body.indicatorRows,
        reportingFreq: body.reporting_freq || body.reportingFreq,
        verifier: body.verifier,
        status: body.status || 'draft',
      },
    });

    return NextResponse.json(toApiResponse(project), { status: 201 });
  } catch (error) {
    console.error('Failed to create project:', error);
    return NextResponse.json(
      { error: 'Failed to create project' },
      { status: 500 }
    );
  }
}
