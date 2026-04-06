import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { Project } from '@/generated/prisma';

type RouteParams = { params: Promise<{ id: string }> };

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

export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    const project = await prisma.project.findUnique({
      where: { id },
    });

    if (!project) {
      return NextResponse.json(
        { error: 'Project not found' },
        { status: 404 }
      );
    }

    return NextResponse.json(toApiResponse(project));
  } catch (error) {
    console.error('Failed to fetch project:', error);
    return NextResponse.json(
      { error: 'Failed to fetch project' },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const body = await request.json();

    const project = await prisma.project.update({
      where: { id },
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
        status: body.status,
      },
    });

    return NextResponse.json(toApiResponse(project));
  } catch (error) {
    console.error('Failed to update project:', error);
    return NextResponse.json(
      { error: 'Failed to update project' },
      { status: 500 }
    );
  }
}

// PATCH is the same as PUT for partial updates
export async function PATCH(request: NextRequest, { params }: RouteParams) {
  return PUT(request, { params });
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    await prisma.project.delete({
      where: { id },
    });

    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.error('Failed to delete project:', error);
    return NextResponse.json(
      { error: 'Failed to delete project' },
      { status: 500 }
    );
  }
}
