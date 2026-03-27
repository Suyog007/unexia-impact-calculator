"""Pydantic schemas for project input/output."""

from datetime import datetime
from typing import Optional, List
from uuid import UUID

from pydantic import BaseModel, Field, field_validator


class ProjectBase(BaseModel):
    """Base schema for project data."""

    name: str = Field(..., min_length=1, max_length=255, description="Project name")
    description: Optional[str] = Field(None, description="Project description")

    # Location and population
    country: str = Field(..., min_length=2, max_length=100, description="Country name or ISO code")
    target_population_description: str = Field(
        ..., min_length=1, max_length=255, description="Description of target population"
    )
    target_population_size: int = Field(..., gt=0, description="Size of target population")
    age_min: int = Field(default=0, ge=0, le=100, description="Minimum age of target population")
    age_max: int = Field(default=100, ge=0, le=100, description="Maximum age of target population")

    # Disease and intervention
    disease_focus: str = Field(
        ..., min_length=1, max_length=255, description="Primary disease or health condition"
    )
    intervention_type: str = Field(
        ..., min_length=1, max_length=255, description="Type of intervention"
    )
    intervention_description: Optional[str] = Field(None, description="Detailed intervention description")

    # Budget and timeline
    budget_usd: float = Field(..., gt=0, description="Total budget in USD")
    start_year: int = Field(..., ge=2020, le=2100, description="Project start year")
    end_year: int = Field(..., ge=2020, le=2100, description="Project end year")
    horizon_years: int = Field(default=100, ge=1, le=100, description="Simulation horizon in years")

    # Coverage parameters
    coverage_rate: float = Field(
        default=0.5, ge=0.0, le=1.0, description="Coverage rate (0-1)"
    )
    implementation_factor: float = Field(
        default=0.8, ge=0.0, le=1.0, description="Implementation factor (efficacy to effectiveness)"
    )

    @field_validator("age_max")
    @classmethod
    def age_max_greater_than_min(cls, v: int, info) -> int:
        if "age_min" in info.data and v < info.data["age_min"]:
            raise ValueError("age_max must be greater than or equal to age_min")
        return v

    @field_validator("end_year")
    @classmethod
    def end_year_after_start(cls, v: int, info) -> int:
        if "start_year" in info.data and v < info.data["start_year"]:
            raise ValueError("end_year must be greater than or equal to start_year")
        return v


class ProjectCreate(ProjectBase):
    """Schema for creating a new project."""
    pass


class ProjectUpdate(BaseModel):
    """Schema for updating an existing project."""

    name: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = None
    country: Optional[str] = Field(None, min_length=2, max_length=100)
    target_population_description: Optional[str] = Field(None, min_length=1, max_length=255)
    target_population_size: Optional[int] = Field(None, gt=0)
    age_min: Optional[int] = Field(None, ge=0, le=100)
    age_max: Optional[int] = Field(None, ge=0, le=100)
    disease_focus: Optional[str] = Field(None, min_length=1, max_length=255)
    intervention_type: Optional[str] = Field(None, min_length=1, max_length=255)
    intervention_description: Optional[str] = None
    budget_usd: Optional[float] = Field(None, gt=0)
    start_year: Optional[int] = Field(None, ge=2020, le=2100)
    end_year: Optional[int] = Field(None, ge=2020, le=2100)
    horizon_years: Optional[int] = Field(None, ge=1, le=100)
    coverage_rate: Optional[float] = Field(None, ge=0.0, le=1.0)
    implementation_factor: Optional[float] = Field(None, ge=0.0, le=1.0)


class ProjectResponse(ProjectBase):
    """Schema for project response."""

    id: UUID
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class ProjectList(BaseModel):
    """Schema for listing projects."""

    projects: List[ProjectResponse]
    total: int
    page: int = 1
    page_size: int = 10
