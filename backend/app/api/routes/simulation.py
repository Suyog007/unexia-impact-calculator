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
    EvidenceSource,
    ReferenceData,
)
from app.services.data_service import get_data_service
from app.services.impact_calculator import (
    get_impact_calculator,
    ImpactCalculationInput,
)
from app.services.ai_evidence import get_evidence_service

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

        # ============================================================
        # SECTION 1: USER INPUT DATA (from project form)
        # ============================================================
        logger.info("=" * 80)
        logger.info("VALIDATION REPORT - IMPACT CALCULATION")
        logger.info("=" * 80)
        logger.info("")
        logger.info("SECTION 1: USER INPUT DATA (from project form)")
        logger.info("-" * 50)
        logger.info(f"  Project Name: {project.project_name}")
        logger.info(f"  Country: {project.country}")
        logger.info(f"  Health Area (Disease): {disease}")
        logger.info(f"  Intervention Type: {project.intervention_type}")
        logger.info(f"  Target Population Size: {pop_size:,}")
        logger.info(f"  Population Reached: {pop_reached:,}")
        logger.info(f"  Total Budget (USD): ${budget:,.2f}")
        logger.info(f"  Time Horizon (years): {horizon}")
        logger.info(f"  User Effect Size (from form): {project.effect_size}%")
        logger.info(f"  User Disability Weight (from form): {project.disability_weight}")
        logger.info(f"  Calculated Coverage Rate: {calculated_coverage:.2%}")
        logger.info("")

        # Fetch baseline data (AI estimates disease parameters for any country)
        project_data = await data_service.get_project_data(
            country=project.country,
            disease=disease,
            target_population_size=pop_size,
        )

        # ============================================================
        # SECTION 2: AI BASELINE DATA ESTIMATION
        # ============================================================
        logger.info("SECTION 2: AI BASELINE DATA ESTIMATION")
        logger.info("-" * 50)
        baseline = project_data.baseline
        logger.info(f"  Country: {baseline.country}")
        logger.info(f"  Disease: {baseline.disease}")
        logger.info(f"  Data Source: {baseline.data_source}")
        logger.info("")
        logger.info("  AI-Estimated Parameters:")
        logger.info(f"    baseline_prevalence: {baseline.baseline_prevalence:.4f} ({baseline.baseline_prevalence:.2%})")
        logger.info(f"    disability_weight: {baseline.disability_weight:.4f}")
        logger.info(f"    vsly_usd: ${baseline.vsly_usd:,.2f}")
        logger.info(f"    average_years_with_disease: {baseline.average_years_with_disease:.1f} years")
        logger.info(f"    incidence_rate: {baseline.incidence_rate:.4f}" if baseline.incidence_rate else "    incidence_rate: N/A")
        logger.info(f"    remission_rate: {baseline.remission_rate:.4f}" if baseline.remission_rate else "    remission_rate: N/A")
        logger.info(f"    mortality_relative_risk: {baseline.mortality_relative_risk:.2f}" if baseline.mortality_relative_risk else "    mortality_relative_risk: N/A")
        logger.info(f"    default_efficacy: {baseline.default_efficacy:.2%}")
        logger.info("")
        logger.info("  Confidence Levels:")
        if baseline.field_confidence:
            for field, confidence in baseline.field_confidence.items():
                logger.info(f"    {field}: {confidence}")
        logger.info("")
        logger.info("  Sources:")
        if baseline.field_sources:
            for field, sources in baseline.field_sources.items():
                if sources:
                    for src in sources:
                        logger.info(f"    {field}: {src.get('name', 'Unknown')} - {src.get('url', 'No URL')}")
        logger.info("")
        logger.info(f"  Requires Review: {baseline.requires_review}")
        logger.info(f"  Review Flags: {baseline.review_flags}")
        logger.info("")

        # ============================================================
        # SECTION 3: EFFICACY DETERMINATION
        # ============================================================
        logger.info("SECTION 3: EFFICACY DETERMINATION")
        logger.info("-" * 50)
        logger.info("  Priority: request override > AI evidence > user effect_size > default")
        logger.info("")

        # Determine efficacy - priority: request override > AI evidence > project effect_size > data default
        efficacy = request.efficacy_override
        evidence_summary = None
        evidence_sources = None
        efficacy_source = None

        if efficacy is not None:
            efficacy_source = "request_override"
            logger.info(f"  Using REQUEST OVERRIDE efficacy: {efficacy:.2%}")

        if efficacy is None:
            # Try AI evidence search if enabled and no project efficacy specified
            if request.use_ai_evidence and (project_efficacy is None or project_efficacy == 0):
                logger.info("  Attempting AI EVIDENCE SEARCH...")
                try:
                    evidence_service = get_evidence_service()
                    evidence_result = await evidence_service.search_evidence(
                        intervention_type=project.intervention_type or "health intervention",
                        disease=disease,
                        country=project.country,
                        intervention_details=project.description,
                    )

                    efficacy = evidence_result.efficacy_estimate
                    evidence_summary = evidence_result.summary
                    evidence_sources = [
                        {
                            "source": src.get("source", "Unknown"),
                            "finding": src.get("finding", ""),
                            "efficacy_estimate": src.get("efficacy_contribution", 0.0),
                            "confidence": evidence_result.confidence,
                        }
                        for src in evidence_result.sources
                    ]
                    efficacy_source = "ai_evidence"

                    logger.info(f"  AI Evidence Search SUCCESS")
                    logger.info(f"    Efficacy Estimate: {efficacy:.2%}")
                    logger.info(f"    Confidence: {evidence_result.confidence}")
                    logger.info(f"    Summary: {evidence_summary}")
                    logger.info("    Sources:")
                    for src in evidence_sources:
                        logger.info(f"      - {src['source']}: {src['finding'][:100]}...")

                except Exception as e:
                    logger.warning(f"  AI evidence search FAILED: {e}")
                    efficacy = None  # Fall through to next option

            # If AI search didn't provide efficacy, check project effect_size
            if efficacy is None and project_efficacy is not None and project_efficacy > 0:
                efficacy = project_efficacy
                efficacy_source = "user_input"
                evidence_summary = (
                    f"Using project-specified effect size of {efficacy*100:.1f}% for "
                    f"{project.intervention_type or 'intervention'} targeting {disease}."
                )
                logger.info(f"  Using USER INPUT effect_size: {efficacy:.2%}")

            # If still no efficacy, use default from baseline data
            if efficacy is None:
                efficacy = project_data.baseline.default_efficacy
                efficacy_source = "default"
                evidence_summary = (
                    f"Using default efficacy estimate of {efficacy*100:.0f}% for "
                    f"{project.intervention_type or 'intervention'} targeting {disease}. "
                    f"This is a conservative estimate based on literature review."
                )
                logger.info(f"  Using DEFAULT efficacy: {efficacy:.2%}")

        logger.info("")
        logger.info(f"  FINAL EFFICACY: {efficacy:.4f} ({efficacy:.2%})")
        logger.info(f"  SOURCE: {efficacy_source}")
        logger.info("")

        # Apply overrides if provided, otherwise use calculated/default values
        coverage_rate = request.coverage_rate_override or calculated_coverage
        implementation_factor = request.implementation_factor_override or 0.85  # default 85%
        horizon_years = request.horizon_years_override or horizon

        # Use project disability_weight if provided, otherwise use from data
        disability_weight = project_dw if project_dw and project_dw > 0 else project_data.baseline.disability_weight

        # ============================================================
        # SECTION 4: CALCULATION PARAMETERS (Final Values Used)
        # ============================================================
        logger.info("SECTION 4: CALCULATION PARAMETERS (Final Values Used)")
        logger.info("-" * 50)
        logger.info(f"  target_population: {pop_size:,}")
        logger.info(f"  baseline_prevalence: {project_data.baseline.baseline_prevalence:.4f}")
        logger.info(f"  disability_weight: {disability_weight:.4f}")
        logger.info(f"  average_years_with_disease: {project_data.baseline.average_years_with_disease:.1f}")
        logger.info(f"  efficacy: {efficacy:.4f}")
        logger.info(f"  coverage_rate: {coverage_rate:.4f}")
        logger.info(f"  implementation_factor: {implementation_factor:.4f}")
        logger.info(f"  budget_usd: ${budget:,.2f}")
        logger.info(f"  vsly_usd: ${project_data.baseline.vsly_usd:,.2f}")
        logger.info(f"  horizon_years: {horizon_years}")
        logger.info("")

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

        # ============================================================
        # SECTION 5: STEP-BY-STEP CALCULATIONS
        # ============================================================
        logger.info("SECTION 5: STEP-BY-STEP CALCULATIONS")
        logger.info("-" * 50)
        logger.info("")
        logger.info("  Step 1: Adjusted Effect (Population-level)")
        logger.info("    Formula: adjusted_effect = efficacy × coverage_rate × implementation_factor")
        logger.info(f"    adjusted_effect = {efficacy:.4f} × {coverage_rate:.4f} × {implementation_factor:.4f}")
        logger.info(f"    adjusted_effect = {result.adjusted_effect:.6f}")
        logger.info("")
        logger.info("  Step 2: Cases Prevented Per Year")
        logger.info("    Formula: cases_prevented = target_population × baseline_prevalence × adjusted_effect")
        logger.info(f"    cases_prevented = {pop_size:,} × {project_data.baseline.baseline_prevalence:.4f} × {result.adjusted_effect:.6f}")
        logger.info(f"    cases_prevented = {result.cases_prevented_per_year:,.2f}")
        logger.info("")
        logger.info("  Step 3: Utility Gain (HLY per case)")
        logger.info("    Formula: utility_gain = 1 - disability_weight")
        logger.info(f"    utility_gain = 1 - {disability_weight:.4f}")
        logger.info(f"    utility_gain = {result.utility_gain:.4f}")
        logger.info("")
        hly_per_case = project_data.baseline.average_years_with_disease * result.utility_gain
        logger.info("  Step 4: HLY Per Case Prevented")
        logger.info("    Formula: hly_per_case = average_years_with_disease × utility_gain")
        logger.info(f"    hly_per_case = {project_data.baseline.average_years_with_disease:.1f} × {result.utility_gain:.4f}")
        logger.info(f"    hly_per_case = {hly_per_case:.4f}")
        logger.info("")
        logger.info("  Step 5: Total HLY (with ramp-up over horizon)")
        logger.info("    Formula: total_hly = Σ(cases_prevented × ramp_up_factor × hly_per_case) for each year")
        logger.info("    Ramp-up: Year 0=0%, Year 1=33%, Year 2=67%, Year 3+=100%")
        logger.info(f"    Horizon: {horizon_years} years")
        logger.info(f"    total_hly = {result.total_hly_gained:,.2f}")
        logger.info("")
        logger.info("  Step 6: Dollar Value")
        logger.info("    Formula: dollar_value = total_hly × vsly_usd")
        logger.info(f"    dollar_value = {result.total_hly_gained:,.2f} × ${project_data.baseline.vsly_usd:,.2f}")
        logger.info(f"    dollar_value = ${result.dollar_value:,.2f}")
        logger.info("")
        logger.info("  Step 7: Cost Per HLY")
        logger.info("    Formula: cost_per_hly = budget_usd / total_hly")
        logger.info(f"    cost_per_hly = ${budget:,.2f} / {result.total_hly_gained:,.2f}")
        logger.info(f"    cost_per_hly = ${result.cost_per_hly:,.2f}")
        logger.info("")

        # ============================================================
        # SECTION 6: FINAL RESULTS
        # ============================================================
        logger.info("SECTION 6: FINAL RESULTS")
        logger.info("-" * 50)
        logger.info(f"  Total Healthy Life Years (HLY) Gained: {result.total_hly_gained:,.2f}")
        logger.info(f"  Monetized Value (USD): ${result.dollar_value:,.2f}")
        logger.info(f"  Cost Per HLY: ${result.cost_per_hly:,.2f}")
        logger.info(f"  Cases Prevented Per Year: {result.cases_prevented_per_year:,.2f}")
        logger.info("")
        logger.info("=" * 80)
        logger.info("END OF VALIDATION REPORT")
        logger.info("=" * 80)

        # Create simulation result record
        simulation_id = uuid.uuid4()

        # Extract provenance information from baseline data
        field_provenance = dict(project_data.baseline.field_provenance or {})
        field_confidence = dict(project_data.baseline.field_confidence or {})
        field_reasoning = dict(project_data.baseline.field_reasoning or {})
        field_sources = dict(project_data.baseline.field_sources or {})
        ai_estimation_metadata = project_data.baseline.ai_estimation_metadata
        requires_review = project_data.baseline.requires_review
        review_flags = list(project_data.baseline.review_flags or [])

        # Remove default_efficacy from provenance (we'll add actual efficacy instead)
        field_provenance.pop("default_efficacy", None)
        field_confidence.pop("default_efficacy", None)
        field_reasoning.pop("default_efficacy", None)
        field_sources.pop("default_efficacy", None)
        if "default_efficacy" in review_flags:
            review_flags.remove("default_efficacy")

        # Track efficacy provenance (where the actual efficacy came from)
        efficacy_provenance = "default"
        efficacy_confidence = "medium"
        efficacy_reasoning = evidence_summary or f"Using default efficacy of {efficacy*100:.1f}%"

        if request.efficacy_override is not None:
            efficacy_provenance = "user_override"
            efficacy_confidence = "high"
            efficacy_reasoning = f"User-specified efficacy override of {efficacy*100:.1f}%"
        elif evidence_sources and len(evidence_sources) > 0:
            efficacy_provenance = "ai_evidence"
            efficacy_confidence = evidence_sources[0].get("confidence", "medium") if evidence_sources else "medium"
            # reasoning already set from evidence_summary
        elif project_efficacy is not None and project_efficacy > 0:
            efficacy_provenance = "user_input"
            efficacy_confidence = "high"
            efficacy_reasoning = f"User-specified effect size of {efficacy*100:.1f}% from project form"

        # Add efficacy provenance
        field_provenance["efficacy"] = efficacy_provenance
        field_confidence["efficacy"] = efficacy_confidence
        field_reasoning["efficacy"] = efficacy_reasoning

        # Build field_values dict with all parameter values ACTUALLY USED in calculation
        field_values = {
            "baseline_prevalence": project_data.baseline.baseline_prevalence,
            "disability_weight": disability_weight,
            "vsly_usd": project_data.baseline.vsly_usd,
            "average_years_with_disease": project_data.baseline.average_years_with_disease,
            "efficacy": efficacy,  # Actual efficacy used, not default_efficacy
        }
        # Add optional fields if present
        if project_data.baseline.incidence_rate is not None:
            field_values["incidence_rate"] = project_data.baseline.incidence_rate
        if project_data.baseline.remission_rate is not None:
            field_values["remission_rate"] = project_data.baseline.remission_rate
        if project_data.baseline.mortality_relative_risk is not None:
            field_values["mortality_relative_risk"] = project_data.baseline.mortality_relative_risk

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
                evidence_sources=evidence_sources,
                simulation_type="prospective",
                # Provenance tracking
                field_provenance=field_provenance,
                field_confidence=field_confidence,
                field_reasoning=field_reasoning,
                field_sources=field_sources,
                field_values=field_values,
                ai_estimation_metadata=ai_estimation_metadata,
                requires_review=requires_review,
                review_flags=review_flags,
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
            # Provenance tracking
            field_provenance=field_provenance,
            field_confidence=field_confidence,
            field_reasoning=field_reasoning,
            field_sources=field_sources,
            field_values=field_values,
            ai_estimation_metadata=ai_estimation_metadata,
            requires_review=requires_review,
            review_flags=review_flags,
            created_at=datetime.utcnow(),
            simulation_type="prospective",
        )

    except Exception as e:
        logger.error(f"Simulation failed: {str(e)}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Simulation failed: {str(e)}",
        )


@router.get("/{project_id}/latest", response_model=SimulationResponse)
async def get_latest_simulation(
    project_id: UUID,
    db: AsyncSession = Depends(get_db),
) -> SimulationResponse:
    """Get the latest simulation result for a project."""
    try:
        # Query for the most recent simulation result for this project
        from sqlalchemy import select, desc

        stmt = select(SimulationResult).where(
            SimulationResult.project_id == project_id
        ).order_by(desc(SimulationResult.created_at)).limit(1)

        result = await db.execute(stmt)
        sim_result = result.scalar_one_or_none()

        if not sim_result:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"No simulation results found for project {project_id}",
            )

        # Build yearly impact from stored data if available
        yearly_impact = []
        # Note: yearly impact is not stored in DB currently, so this will be empty
        # In production, you'd want to store this or recalculate

        return SimulationResponse(
            simulation_id=sim_result.id,
            project_id=sim_result.project_id,
            parameters=SimulationParameters(
                target_population=int(sim_result.baseline_prevalence * 100000),  # Approximate
                baseline_prevalence=sim_result.baseline_prevalence,
                disability_weight=sim_result.disability_weight,
                efficacy=sim_result.efficacy,
                coverage_rate=sim_result.coverage_rate,
                implementation_factor=sim_result.implementation_factor,
                horizon_years=100,  # Default, not stored
                vsly_usd=sim_result.vsly_usd,
                adjusted_effect=sim_result.adjusted_effect,
                utility_gain=1.0 - sim_result.disability_weight,
            ),
            cases_prevented_per_year=sim_result.cases_prevented_per_year,
            total_hly_gained=sim_result.total_hly_gained,
            dollar_value=sim_result.dollar_value,
            cost_per_hly=sim_result.cost_per_hly,
            yearly_impact=yearly_impact,
            evidence_summary=sim_result.evidence_summary,
            evidence_sources=sim_result.evidence_sources,
            data_sources=sim_result.data_sources or {},
            # Provenance tracking
            field_provenance=sim_result.field_provenance,
            field_confidence=sim_result.field_confidence,
            field_reasoning=sim_result.field_reasoning,
            field_sources=sim_result.field_sources,
            field_values=sim_result.field_values,
            ai_estimation_metadata=sim_result.ai_estimation_metadata,
            requires_review=sim_result.requires_review,
            review_flags=sim_result.review_flags,
            created_at=sim_result.created_at,
            simulation_type=sim_result.simulation_type or "prospective",
        )

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to get latest simulation: {str(e)}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to get simulation: {str(e)}",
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
