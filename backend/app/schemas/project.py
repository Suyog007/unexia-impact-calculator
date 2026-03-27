"""Pydantic schemas for project input/output."""

from datetime import datetime
from typing import Optional, List, Any
from uuid import UUID

from pydantic import BaseModel, Field


class EvidenceRow(BaseModel):
    """Schema for evidence row data."""
    id: str
    title: str = ""
    type: str = ""
    url: str = ""


class BudgetRow(BaseModel):
    """Schema for budget row data."""
    id: str
    component: str = ""
    y1: str = ""
    y2: str = ""
    y3: str = ""


class MilestoneRow(BaseModel):
    """Schema for milestone row data."""
    id: str
    desc: str = ""
    date: str = ""
    method: str = ""


class IndicatorRow(BaseModel):
    """Schema for indicator row data."""
    id: str
    name: str = ""
    level: str = ""
    baseline: str = ""
    target: str = ""


class ProjectBase(BaseModel):
    """Base schema for project data - all fields from the 9-section form."""

    # Section 1: Project Identity
    project_name: str = Field(..., min_length=1, max_length=255, description="Project name")
    project_id_custom: Optional[str] = Field(None, max_length=100, description="User-defined project ID")
    org: Optional[str] = Field(None, max_length=255, description="Implementing organisation")
    country: str = Field(..., min_length=2, max_length=100, description="Country name or ISO code")
    region: Optional[str] = Field(None, max_length=255, description="Region or sub-national area")
    funder: Optional[str] = Field(None, max_length=100, description="Fund or funder")
    lead_agency: Optional[str] = Field(None, max_length=100, description="UN lead agency")
    description: Optional[str] = Field(None, description="Project description")
    health_area: Optional[str] = Field(None, max_length=100, description="NCD / health area")
    impl_tier: Optional[str] = Field(None, max_length=20, description="Implementation tier")

    # Section 2: Target Population
    pop_size: Optional[str] = Field(None, max_length=50, description="Total target population")
    pop_reached: Optional[str] = Field(None, max_length=50, description="People directly reached")
    age_min: Optional[str] = Field(None, max_length=10, description="Minimum age")
    age_max: Optional[str] = Field(None, max_length=10, description="Maximum age")
    sex_disag: Optional[str] = Field(None, max_length=50, description="Sex disaggregation")
    prevalence: Optional[str] = Field(None, max_length=20, description="Baseline disease prevalence")
    prev_source: Optional[str] = Field(None, max_length=255, description="Prevalence data source")
    prev_year: Optional[str] = Field(None, max_length=10, description="Prevalence year")
    pop_desc: Optional[str] = Field(None, description="Population description")

    # Section 3: Intervention
    intervention_type: Optional[str] = Field(None, max_length=100, description="Intervention type")
    who_class: Optional[str] = Field(None, max_length=100, description="WHO classification")
    interventions: Optional[str] = Field(None, description="Interventions planned")
    mechanism: Optional[str] = Field(None, description="Expected mechanism of action")
    param_changed: Optional[str] = Field(None, max_length=50, description="Primary parameter changed")
    effect_size: Optional[str] = Field(None, max_length=20, description="Estimated effect size")
    effect_onset: Optional[str] = Field(None, max_length=10, description="Effect onset years")
    effect_duration: Optional[str] = Field(None, max_length=50, description="Effect duration")

    # Section 4: Evidence
    evidence_quality: Optional[str] = Field(None, max_length=50, description="Overall evidence quality")
    disability_weight: Optional[str] = Field(None, max_length=20, description="Disability weight")
    gbd_cause: Optional[str] = Field(None, max_length=255, description="GBD cause name")
    vsly_source: Optional[str] = Field(None, max_length=100, description="VSLY source")
    life_table_source: Optional[str] = Field(None, max_length=100, description="Life table source")
    evidence_rows: Optional[List[EvidenceRow]] = Field(None, description="Evidence source rows")

    # Section 5: Timeline
    start_date: Optional[str] = Field(None, max_length=20, description="Project start date")
    end_date: Optional[str] = Field(None, max_length=20, description="Project end date")
    horizon: Optional[str] = Field(None, max_length=10, description="Model horizon years")
    discount_rate: Optional[str] = Field(None, max_length=10, description="Discount rate")
    age_weighting: Optional[str] = Field(None, max_length=20, description="Age weighting")

    # Section 6: Budget
    total_budget: Optional[str] = Field(None, max_length=50, description="Total project budget")
    currency: Optional[str] = Field(None, max_length=10, description="Currency")
    grant_amount: Optional[str] = Field(None, max_length=50, description="Grant amount")
    budget_rows: Optional[List[BudgetRow]] = Field(None, description="Budget breakdown rows")

    # Section 7: Milestones
    milestone_rows: Optional[List[MilestoneRow]] = Field(None, description="Milestone rows")

    # Section 8: Model Parameters
    model_notes: Optional[str] = Field(None, description="Additional model notes")
    oracle_data_sources: Optional[str] = Field(None, description="Oracle data sources to monitor")

    # Section 9: Indicators & MRV
    indicator_rows: Optional[List[IndicatorRow]] = Field(None, description="Indicator rows")
    reporting_freq: Optional[str] = Field(None, max_length=20, description="Reporting frequency")
    verifier: Optional[str] = Field(None, max_length=255, description="Independent verifier")


class ProjectCreate(ProjectBase):
    """Schema for creating a new project."""
    status: str = Field(default="draft", description="Project status")


class ProjectUpdate(BaseModel):
    """Schema for updating an existing project - all fields optional."""

    status: Optional[str] = None

    # Section 1: Project Identity
    project_name: Optional[str] = Field(None, min_length=1, max_length=255)
    project_id_custom: Optional[str] = Field(None, max_length=100)
    org: Optional[str] = Field(None, max_length=255)
    country: Optional[str] = Field(None, min_length=2, max_length=100)
    region: Optional[str] = Field(None, max_length=255)
    funder: Optional[str] = Field(None, max_length=100)
    lead_agency: Optional[str] = Field(None, max_length=100)
    description: Optional[str] = None
    health_area: Optional[str] = Field(None, max_length=100)
    impl_tier: Optional[str] = Field(None, max_length=20)

    # Section 2: Target Population
    pop_size: Optional[str] = Field(None, max_length=50)
    pop_reached: Optional[str] = Field(None, max_length=50)
    age_min: Optional[str] = Field(None, max_length=10)
    age_max: Optional[str] = Field(None, max_length=10)
    sex_disag: Optional[str] = Field(None, max_length=50)
    prevalence: Optional[str] = Field(None, max_length=20)
    prev_source: Optional[str] = Field(None, max_length=255)
    prev_year: Optional[str] = Field(None, max_length=10)
    pop_desc: Optional[str] = None

    # Section 3: Intervention
    intervention_type: Optional[str] = Field(None, max_length=100)
    who_class: Optional[str] = Field(None, max_length=100)
    interventions: Optional[str] = None
    mechanism: Optional[str] = None
    param_changed: Optional[str] = Field(None, max_length=50)
    effect_size: Optional[str] = Field(None, max_length=20)
    effect_onset: Optional[str] = Field(None, max_length=10)
    effect_duration: Optional[str] = Field(None, max_length=50)

    # Section 4: Evidence
    evidence_quality: Optional[str] = Field(None, max_length=50)
    disability_weight: Optional[str] = Field(None, max_length=20)
    gbd_cause: Optional[str] = Field(None, max_length=255)
    vsly_source: Optional[str] = Field(None, max_length=100)
    life_table_source: Optional[str] = Field(None, max_length=100)
    evidence_rows: Optional[List[EvidenceRow]] = None

    # Section 5: Timeline
    start_date: Optional[str] = Field(None, max_length=20)
    end_date: Optional[str] = Field(None, max_length=20)
    horizon: Optional[str] = Field(None, max_length=10)
    discount_rate: Optional[str] = Field(None, max_length=10)
    age_weighting: Optional[str] = Field(None, max_length=20)

    # Section 6: Budget
    total_budget: Optional[str] = Field(None, max_length=50)
    currency: Optional[str] = Field(None, max_length=10)
    grant_amount: Optional[str] = Field(None, max_length=50)
    budget_rows: Optional[List[BudgetRow]] = None

    # Section 7: Milestones
    milestone_rows: Optional[List[MilestoneRow]] = None

    # Section 8: Model Parameters
    model_notes: Optional[str] = None
    oracle_data_sources: Optional[str] = None

    # Section 9: Indicators & MRV
    indicator_rows: Optional[List[IndicatorRow]] = None
    reporting_freq: Optional[str] = Field(None, max_length=20)
    verifier: Optional[str] = Field(None, max_length=255)


class ProjectResponse(ProjectBase):
    """Schema for project response."""

    id: UUID
    status: str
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
