"""Simulation API endpoints."""

import logging
import uuid
from uuid import UUID
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.database import get_db
from app.db.models import Project, SimulationResult
from app.schemas.simulation import (
    SimulationRequest,
    SimulationResponse,
    SimulationParameters,
    YearlyImpact,
    ReferenceData,
)
from app.services.data_service import get_data_service
from app.services.impact_calculator import (
    get_impact_calculator,
    ImpactCalculationInput,
)

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/simulation", tags=["Simulation"])


def safe_int(value: str | None, default: int = 0) -> int:
    """Safely convert string to int."""
    if value is None or value == "":
        return default
    try:
        return int(value)
    except (ValueError, TypeError):
        return default


def safe_float(value: str | None, default: float = 0.0) -> float:
    """Safely convert string to float."""
    if value is None or value == "":
        return default
    try:
        return float(value)
    except (ValueError, TypeError):
        return default


@router.post("/{project_id}/simulate", response_model=SimulationResponse)
async def run_simulation(
    project_id: UUID,
    request: SimulationRequest,
    db: AsyncSession = Depends(get_db),
) -> SimulationResponse:
    """Run an impact simulation for a project.

    This endpoint calculates the Prospective Impact (HLY gained + dollar value)
    for a health intervention project.

    The calculation follows these steps:
    1. Fetch baseline data (prevalence, disability weight, VSLY) from data sources
    2. Optionally search for intervention efficacy using AI
    3. Apply coverage and implementation adjustments
    4. Run the simplified HLY calculation
    5. Return results with yearly breakdown
    """
    # Get the project
    project = await db.get(Project, project_id)
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Project {project_id} not found",
        )

    # Get services
    data_service = get_data_service()
    calculator = get_impact_calculator()

    try:
        # Map new schema fields to calculation inputs
        # health_area maps to disease for data lookup
        disease = project.health_area or "tobacco"  # default to tobacco if not set

        # Parse numeric fields from strings
        pop_size = safe_int(project.pop_size, 100000)
        pop_reached = safe_int(project.pop_reached, 0)
        age_min = safe_int(project.age_min, 25)
        age_max = safe_int(project.age_max, 64)
        budget = safe_float(project.total_budget, 1000000)
        horizon = safe_int(project.horizon, 100)

        # Calculate coverage rate from pop_reached / pop_size
        if pop_size > 0 and pop_reached > 0:
            calculated_coverage = min(pop_reached / pop_size, 1.0)
        else:
            calculated_coverage = 0.6  # default 60% coverage

        # Get effect_size from project if available, convert from percentage
        project_efficacy = None
        if project.effect_size:
            effect_pct = safe_float(project.effect_size, 0)
            if effect_pct > 0:
                # effect_size is stored as percentage (e.g., "15" for 15%)
                project_efficacy = effect_pct / 100.0 if effect_pct > 1 else effect_pct

        # Get disability_weight from project if available
        project_dw = None
        if project.disability_weight:
            project_dw = safe_float(project.disability_weight, 0)

        # Fetch baseline data
        project_data = await data_service.get_project_data(
            country=project.country,
            disease=disease,
            target_population_size=pop_size,
            age_min=age_min,
            age_max=age_max,
        )
        logger.info(f"Fetched baseline data for {project.country}/{disease}")

        # Determine efficacy - priority: request override > project effect_size > data default
        efficacy = request.efficacy_override
        evidence_summary = None
        evidence_sources = None

        if efficacy is None:
            if project_efficacy is not None and project_efficacy > 0:
                efficacy = project_efficacy
                evidence_summary = (
                    f"Using project-specified effect size of {efficacy*100:.1f}% for "
                    f"{project.intervention_type or 'intervention'} targeting {disease}."
                )
                logger.info(f"Using project effect_size: {efficacy}")
            else:
                # Use default efficacy from baseline data
                efficacy = project_data.baseline.default_efficacy
                evidence_summary = (
                    f"Using default efficacy estimate of {efficacy*100:.0f}% for "
                    f"{project.intervention_type or 'intervention'} targeting {disease}. "
                    f"This is a conservative estimate based on literature review."
                )
                logger.info(f"Using default efficacy: {efficacy}")

        # Apply overrides if provided, otherwise use calculated/default values
        coverage_rate = request.coverage_rate_override or calculated_coverage
        implementation_factor = request.implementation_factor_override or 0.85  # default 85%
        horizon_years = request.horizon_years_override or horizon

        # Use project disability_weight if provided, otherwise use from data
        disability_weight = project_dw if project_dw and project_dw > 0 else project_data.baseline.disability_weight

        # Prepare calculation input
        calc_input = ImpactCalculationInput(
            target_population=pop_size,
            baseline_prevalence=project_data.baseline.baseline_prevalence,
            disability_weight=disability_weight,
            average_years_with_disease=project_data.baseline.average_years_with_disease,
            efficacy=efficacy,
            coverage_rate=coverage_rate,
            implementation_factor=implementation_factor,
            budget_usd=budget,
            vsly_usd=project_data.baseline.vsly_usd,
            horizon_years=horizon_years,
        )

        # Run calculation
        result = calculator.calculate(calc_input)
        logger.info(f"Calculation complete: {result.total_hly_gained:.0f} HLY, "
                   f"${result.cost_per_hly:.2f}/HLY")

        # Create simulation result record
        simulation_id = uuid.uuid4()

        if request.save_result:
            sim_result = SimulationResult(
                id=simulation_id,
                project_id=project_id,
                baseline_prevalence=result.baseline_prevalence,
                disability_weight=result.disability_weight,
                efficacy=result.efficacy,
                vsly_usd=result.vsly_usd,
                coverage_rate=result.coverage_rate,
                implementation_factor=result.implementation_factor,
                adjusted_effect=result.adjusted_effect,
                cases_prevented_per_year=result.cases_prevented_per_year,
                total_hly_gained=result.total_hly_gained,
                dollar_value=result.dollar_value,
                cost_per_hly=result.cost_per_hly,
                data_sources=project_data.data_quality,
                evidence_summary=evidence_summary,
                simulation_type="prospective",
            )
            db.add(sim_result)
            await db.flush()
            logger.info(f"Saved simulation result: {simulation_id}")

        # Build yearly impact breakdown (first 10 years + every 10th year after)
        yearly_impact = []
        for yr in result.yearly_results:
            if yr.year < 10 or yr.year % 10 == 0:
                yearly_impact.append(YearlyImpact(
                    year=yr.year,
                    cases_prevented=yr.cases_prevented,
                    hly_gained=yr.hly_gained,
                    cumulative_hly=yr.cumulative_hly,
                    ramp_up_factor=yr.ramp_up_factor,
                ))

        # Build response
        return SimulationResponse(
            simulation_id=simulation_id,
            project_id=project_id,
            parameters=SimulationParameters(
                target_population=result.target_population,
                baseline_prevalence=result.baseline_prevalence,
                disability_weight=result.disability_weight,
                efficacy=result.efficacy,
                coverage_rate=result.coverage_rate,
                implementation_factor=result.implementation_factor,
                horizon_years=result.horizon_years,
                vsly_usd=result.vsly_usd,
                adjusted_effect=result.adjusted_effect,
                utility_gain=result.utility_gain,
            ),
            cases_prevented_per_year=result.cases_prevented_per_year,
            total_hly_gained=result.total_hly_gained,
            dollar_value=result.dollar_value,
            cost_per_hly=result.cost_per_hly,
            yearly_impact=yearly_impact,
            evidence_summary=evidence_summary,
            evidence_sources=evidence_sources,
            data_sources=project_data.data_quality,
            created_at=datetime.utcnow(),
            simulation_type="prospective",
        )

    except Exception as e:
        logger.error(f"Simulation failed: {str(e)}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Simulation failed: {str(e)}",
        )


@router.get("/reference/countries")
async def get_supported_countries() -> dict:
    """Get list of countries with available data."""
    data_service = get_data_service()
    countries = await data_service.get_supported_countries()
    return {"countries": countries}


@router.get("/reference/interventions")
async def get_supported_interventions() -> dict:
    """Get list of supported intervention types."""
    data_service = get_data_service()
    interventions = await data_service.get_supported_interventions()
    return {"interventions": interventions}


@router.get("/reference", response_model=ReferenceData)
async def get_reference_data() -> ReferenceData:
    """Get all reference data (countries and intervention types)."""
    data_service = get_data_service()
    countries = await data_service.get_supported_countries()
    interventions = await data_service.get_supported_interventions()
    return ReferenceData(countries=countries, intervention_types=interventions)
