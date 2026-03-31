"""Baseline data API endpoints for data acquisition and provenance tracking."""

import logging
from typing import Optional, List, Dict, Any
from uuid import UUID
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.db.database import get_db
from app.db.models import Project, SimulationResult
from app.services.data_service import get_data_service
from app.services.ai_baseline import get_ai_baseline_service

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/baseline", tags=["Baseline Data"])


# Request/Response Schemas

class FieldProvenance(BaseModel):
    """Provenance information for a single field."""
    value: float
    provenance: str  # "gbd_api", "un_wpp_api", "static_fallback", "ai_estimated", "user_override", "default"
    confidence: str  # "high", "medium", "low"
    reasoning: Optional[str] = None
    sources: Optional[List[str]] = None
    caveats: Optional[List[str]] = None
    requires_review: bool = False


class BaselineDataResponse(BaseModel):
    """Response with baseline data including provenance."""
    country: str
    disease: str
    fields: Dict[str, FieldProvenance]
    data_source: str
    requires_review: bool
    review_flags: List[str]
    ai_metadata: Optional[Dict[str, Any]] = None


class FieldOverride(BaseModel):
    """Schema for overriding a single field."""
    field_name: str
    original_value: float
    override_value: float
    reason: str


class BaselineReviewRequest(BaseModel):
    """Request schema for reviewing baseline data."""
    overrides: List[FieldOverride]
    reviewer_notes: Optional[str] = None
    reviewed_by: Optional[str] = None


class AIEstimationRequest(BaseModel):
    """Request schema for triggering AI estimation."""
    country: str
    disease: str
    intervention_type: Optional[str] = None
    intervention_details: Optional[str] = None
    force_refresh: bool = False


class AIEstimationResponse(BaseModel):
    """Response from AI baseline estimation."""
    country: str
    disease: str
    fields: Dict[str, FieldProvenance]
    overall_confidence: str
    overall_caveats: List[str]
    recommendations: List[str]
    model_used: Optional[str] = None
    timestamp: str
    fields_requiring_review: List[str]


# Endpoints

@router.get("/{project_id}/data", response_model=BaselineDataResponse)
async def get_baseline_data_with_provenance(
    project_id: UUID,
    use_ai: bool = True,
    db: AsyncSession = Depends(get_db),
) -> BaselineDataResponse:
    """Get baseline data with full provenance information for a project.

    Args:
        project_id: The project UUID
        use_ai: Whether to use AI for missing field estimation (default True)

    Returns:
        BaselineDataResponse with all fields and their provenance
    """
    # Get the project
    project = await db.get(Project, project_id)
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Project {project_id} not found",
        )

    try:
        # Get data service and fetch baseline data
        data_service = get_data_service()
        disease = project.health_area or "tobacco"

        baseline_data = await data_service.get_project_data(
            country=project.country,
            disease=disease,
            use_ai=use_ai,
            intervention_context=project.description,
        )

        # Build field provenance response
        fields = {}
        field_names = [
            ("baseline_prevalence", baseline_data.baseline.baseline_prevalence),
            ("disability_weight", baseline_data.baseline.disability_weight),
            ("average_years_with_disease", baseline_data.baseline.average_years_with_disease),
            ("vsly_usd", baseline_data.baseline.vsly_usd),
            ("default_efficacy", baseline_data.baseline.default_efficacy),
        ]

        # Add optional fields if present
        if baseline_data.baseline.incidence_rate is not None:
            field_names.append(("incidence_rate", baseline_data.baseline.incidence_rate))
        if baseline_data.baseline.remission_rate is not None:
            field_names.append(("remission_rate", baseline_data.baseline.remission_rate))
        if baseline_data.baseline.mortality_relative_risk is not None:
            field_names.append(("mortality_relative_risk", baseline_data.baseline.mortality_relative_risk))

        provenance = baseline_data.baseline.field_provenance or {}
        confidence = baseline_data.baseline.field_confidence or {}
        reasoning = baseline_data.baseline.field_reasoning or {}

        for field_name, value in field_names:
            fields[field_name] = FieldProvenance(
                value=value,
                provenance=provenance.get(field_name, "unknown"),
                confidence=confidence.get(field_name, "medium"),
                reasoning=reasoning.get(field_name),
                requires_review=field_name in (baseline_data.baseline.review_flags or []),
            )

        return BaselineDataResponse(
            country=baseline_data.baseline.country,
            disease=baseline_data.baseline.disease,
            fields=fields,
            data_source=baseline_data.baseline.data_source,
            requires_review=baseline_data.baseline.requires_review,
            review_flags=baseline_data.baseline.review_flags or [],
            ai_metadata=baseline_data.baseline.ai_estimation_metadata,
        )

    except Exception as e:
        logger.error(f"Failed to get baseline data: {str(e)}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to get baseline data: {str(e)}",
        )


@router.post("/estimate", response_model=AIEstimationResponse)
async def trigger_ai_estimation(
    request: AIEstimationRequest,
) -> AIEstimationResponse:
    """Trigger AI estimation for baseline data.

    This endpoint directly calls the AI baseline service to estimate
    epidemiological parameters for a given country/disease combination.

    Args:
        request: AIEstimationRequest with country, disease, and optional context

    Returns:
        AIEstimationResponse with all estimated fields and provenance
    """
    try:
        ai_service = get_ai_baseline_service()

        ai_result = await ai_service.estimate_baseline_data(
            country=request.country,
            disease=request.disease,
            intervention_type=request.intervention_type,
            intervention_details=request.intervention_details,
        )

        # Build field provenance response
        fields = {}
        for field_name in [
            "baseline_prevalence",
            "disability_weight",
            "incidence_rate",
            "remission_rate",
            "mortality_relative_risk",
            "average_years_with_disease",
            "vsly_usd",
        ]:
            estimate = getattr(ai_result, field_name)
            fields[field_name] = FieldProvenance(
                value=estimate.value,
                provenance=estimate.provenance.value,
                confidence=estimate.confidence,
                reasoning=estimate.reasoning,
                sources=estimate.sources,
                caveats=estimate.caveats,
                requires_review=estimate.requires_review,
            )

        return AIEstimationResponse(
            country=ai_result.country,
            disease=ai_result.disease,
            fields=fields,
            overall_confidence=ai_result.overall_confidence,
            overall_caveats=ai_result.overall_caveats,
            recommendations=ai_result.recommendations,
            model_used=ai_result.model_used,
            timestamp=ai_result.timestamp,
            fields_requiring_review=ai_result.get_fields_requiring_review(),
        )

    except Exception as e:
        logger.error(f"AI estimation failed: {str(e)}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"AI estimation failed: {str(e)}",
        )


@router.post("/{project_id}/review")
async def submit_baseline_review(
    project_id: UUID,
    request: BaselineReviewRequest,
    db: AsyncSession = Depends(get_db),
) -> Dict[str, Any]:
    """Submit user review/overrides for AI-estimated baseline values.

    This endpoint allows users to override AI-estimated values with
    their own values, documenting the reason for each override.

    Args:
        project_id: The project UUID
        request: BaselineReviewRequest with overrides and reviewer info

    Returns:
        Confirmation with updated override information
    """
    # Get the latest simulation result for this project
    stmt = select(SimulationResult).where(
        SimulationResult.project_id == project_id
    ).order_by(SimulationResult.created_at.desc()).limit(1)

    result = await db.execute(stmt)
    sim_result = result.scalar_one_or_none()

    if not sim_result:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"No simulation results found for project {project_id}",
        )

    try:
        # Build user overrides dictionary
        user_overrides = sim_result.user_overrides or {}
        for override in request.overrides:
            user_overrides[override.field_name] = {
                "original_value": override.original_value,
                "override_value": override.override_value,
                "reason": override.reason,
                "timestamp": datetime.utcnow().isoformat(),
            }

        # Update simulation result
        sim_result.user_overrides = user_overrides
        sim_result.reviewed_by = request.reviewed_by
        sim_result.reviewed_at = datetime.utcnow()
        sim_result.requires_review = False  # Mark as reviewed

        await db.flush()

        logger.info(
            f"Baseline review submitted for project {project_id}: "
            f"{len(request.overrides)} overrides by {request.reviewed_by}"
        )

        return {
            "status": "success",
            "message": f"Review submitted with {len(request.overrides)} overrides",
            "simulation_id": str(sim_result.id),
            "reviewed_by": request.reviewed_by,
            "reviewed_at": sim_result.reviewed_at.isoformat(),
            "overrides_applied": list(user_overrides.keys()),
        }

    except Exception as e:
        logger.error(f"Failed to submit baseline review: {str(e)}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to submit review: {str(e)}",
        )


@router.get("/availability/{country}/{disease}")
async def check_data_availability(
    country: str,
    disease: str,
) -> Dict[str, Any]:
    """Check which data sources have data for the given country/disease.

    This endpoint checks GBD, UN WPP, static fallback, and AI availability
    for the specified country and disease combination.

    Args:
        country: Country name or ISO code
        disease: Disease identifier

    Returns:
        Availability information for each data source
    """
    try:
        data_service = get_data_service()
        availability = await data_service.check_data_availability(country, disease)

        return {
            "country": country,
            "disease": disease,
            "availability": availability,
            "recommendation": _get_data_recommendation(availability),
        }

    except Exception as e:
        logger.error(f"Failed to check data availability: {str(e)}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to check availability: {str(e)}",
        )


def _get_data_recommendation(availability: Dict[str, Any]) -> str:
    """Generate a recommendation based on data availability."""
    sources = availability.get("sources", {})

    if sources.get("gbd_prevalence") and sources.get("un_population"):
        return "Full data available from authoritative sources (GBD + UN WPP)"
    elif sources.get("static_fallback"):
        return "Verified fallback data available for this country/disease"
    elif sources.get("ai_estimation"):
        return "AI estimation available - results will require expert review"
    else:
        return "Limited data available - consider manual data entry"
