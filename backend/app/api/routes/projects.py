"""Project CRUD API endpoints."""

import logging
from typing import List, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.database import get_db
from app.db.models import Project
from app.schemas.project import (
    ProjectCreate,
    ProjectResponse,
    ProjectUpdate,
    ProjectList,
)

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/projects", tags=["Projects"])


@router.post("", response_model=ProjectResponse, status_code=status.HTTP_201_CREATED)
async def create_project(
    project: ProjectCreate,
    db: AsyncSession = Depends(get_db),
) -> ProjectResponse:
    """Create a new project.

    This endpoint creates a new health intervention project that can then
    be used to run impact simulations.
    """
    logger.info(f"Creating project: {project.project_name}")

    # Map all fields from schema to model
    db_project = Project(
        status=project.status,
        # Section 1: Project Identity
        project_name=project.project_name,
        project_id_custom=project.project_id_custom,
        org=project.org,
        country=project.country,
        region=project.region,
        funder=project.funder,
        lead_agency=project.lead_agency,
        description=project.description,
        health_area=project.health_area,
        impl_tier=project.impl_tier,
        # Section 2: Target Population
        pop_size=project.pop_size,
        pop_reached=project.pop_reached,
        age_min=project.age_min,
        age_max=project.age_max,
        sex_disag=project.sex_disag,
        prevalence=project.prevalence,
        prev_source=project.prev_source,
        prev_year=project.prev_year,
        pop_desc=project.pop_desc,
        # Section 3: Intervention
        intervention_type=project.intervention_type,
        who_class=project.who_class,
        interventions=project.interventions,
        mechanism=project.mechanism,
        param_changed=project.param_changed,
        effect_size=project.effect_size,
        effect_onset=project.effect_onset,
        effect_duration=project.effect_duration,
        # Section 4: Evidence
        evidence_quality=project.evidence_quality,
        disability_weight=project.disability_weight,
        gbd_cause=project.gbd_cause,
        vsly_source=project.vsly_source,
        life_table_source=project.life_table_source,
        evidence_rows=[row.model_dump() for row in project.evidence_rows] if project.evidence_rows else None,
        # Section 5: Timeline
        start_date=project.start_date,
        end_date=project.end_date,
        horizon=project.horizon,
        discount_rate=project.discount_rate,
        age_weighting=project.age_weighting,
        # Section 6: Budget
        total_budget=project.total_budget,
        currency=project.currency,
        grant_amount=project.grant_amount,
        budget_rows=[row.model_dump() for row in project.budget_rows] if project.budget_rows else None,
        # Section 7: Milestones
        milestone_rows=[row.model_dump() for row in project.milestone_rows] if project.milestone_rows else None,
        # Section 8: Model Parameters
        model_notes=project.model_notes,
        oracle_data_sources=project.oracle_data_sources,
        # Section 9: Indicators & MRV
        indicator_rows=[row.model_dump() for row in project.indicator_rows] if project.indicator_rows else None,
        reporting_freq=project.reporting_freq,
        verifier=project.verifier,
    )

    db.add(db_project)
    await db.flush()
    await db.refresh(db_project)

    logger.info(f"Created project: {db_project.id}")
    return ProjectResponse.model_validate(db_project)


@router.get("", response_model=ProjectList)
async def list_projects(
    page: int = Query(1, ge=1, description="Page number"),
    page_size: int = Query(10, ge=1, le=100, description="Items per page"),
    country: Optional[str] = Query(None, description="Filter by country"),
    db: AsyncSession = Depends(get_db),
) -> ProjectList:
    """List all projects with pagination.

    Supports filtering by country and pagination.
    """
    # Build query
    query = select(Project)

    if country:
        query = query.where(Project.country.ilike(f"%{country}%"))

    # Get total count
    count_query = select(func.count()).select_from(query.subquery())
    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    # Apply pagination
    offset = (page - 1) * page_size
    query = query.offset(offset).limit(page_size).order_by(Project.created_at.desc())

    # Execute query
    result = await db.execute(query)
    projects = result.scalars().all()

    return ProjectList(
        projects=[ProjectResponse.model_validate(p) for p in projects],
        total=total,
        page=page,
        page_size=page_size,
    )


@router.get("/{project_id}", response_model=ProjectResponse)
async def get_project(
    project_id: UUID,
    db: AsyncSession = Depends(get_db),
) -> ProjectResponse:
    """Get a specific project by ID."""
    project = await db.get(Project, project_id)

    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Project {project_id} not found",
        )

    return ProjectResponse.model_validate(project)


@router.patch("/{project_id}", response_model=ProjectResponse)
async def update_project(
    project_id: UUID,
    project_update: ProjectUpdate,
    db: AsyncSession = Depends(get_db),
) -> ProjectResponse:
    """Update a project.

    Only provided fields will be updated.
    """
    project = await db.get(Project, project_id)

    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Project {project_id} not found",
        )

    # Update only provided fields
    update_data = project_update.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        # Handle nested row objects - convert to dicts for JSON storage
        if field.endswith('_rows') and value is not None:
            value = [row.model_dump() if hasattr(row, 'model_dump') else row for row in value]
        setattr(project, field, value)

    await db.flush()
    await db.refresh(project)

    logger.info(f"Updated project: {project_id}")
    return ProjectResponse.model_validate(project)


@router.delete("/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_project(
    project_id: UUID,
    db: AsyncSession = Depends(get_db),
) -> None:
    """Delete a project and all its simulation results."""
    project = await db.get(Project, project_id)

    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Project {project_id} not found",
        )

    await db.delete(project)
    logger.info(f"Deleted project: {project_id}")


@router.get("/{project_id}/simulations")
async def get_project_simulations(
    project_id: UUID,
    db: AsyncSession = Depends(get_db),
) -> dict:
    """Get all simulation results for a project."""
    project = await db.get(Project, project_id)

    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Project {project_id} not found",
        )

    # Simulations are loaded via relationship
    simulations = project.simulations

    return {
        "project_id": str(project_id),
        "simulation_count": len(simulations),
        "simulations": [
            {
                "id": str(sim.id),
                "total_hly_gained": sim.total_hly_gained,
                "cost_per_hly": sim.cost_per_hly,
                "created_at": sim.created_at.isoformat(),
                "simulation_type": sim.simulation_type,
            }
            for sim in simulations
        ],
    }
