"""Pydantic schemas for simulation request/response."""

from datetime import datetime
from typing import Optional, List, Dict, Any
from uuid import UUID

from pydantic import BaseModel, Field


class SimulationParameters(BaseModel):
    """Parameters used in the simulation."""

    # Input parameters
    target_population: int = Field(..., description="Target population size")
    baseline_prevalence: float = Field(..., description="Baseline disease prevalence (0-1)")
    disability_weight: float = Field(..., description="Disability weight (0-1)")
    efficacy: float = Field(..., description="Intervention efficacy from evidence (0-1)")
    coverage_rate: float = Field(..., description="Coverage rate (0-1)")
    implementation_factor: float = Field(..., description="Implementation factor (0-1)")
    horizon_years: int = Field(..., description="Simulation horizon in years")
    vsly_usd: float = Field(..., description="Value of Statistical Life Year in USD")

    # Calculated parameters
    adjusted_effect: float = Field(..., description="Adjusted effect (efficacy * coverage * impl_factor)")
    utility_gain: float = Field(..., description="Utility gain per case prevented (1 - disability_weight)")


class SimulationRequest(BaseModel):
    """Request schema for running a simulation."""

    # Override efficacy if AI evidence not needed
    efficacy_override: Optional[float] = Field(
        None, ge=0.0, le=1.0, description="Override efficacy (skip AI evidence search)"
    )

    # Optional parameter overrides
    coverage_rate_override: Optional[float] = Field(
        None, ge=0.0, le=1.0, description="Override coverage rate"
    )
    implementation_factor_override: Optional[float] = Field(
        None, ge=0.0, le=1.0, description="Override implementation factor"
    )
    horizon_years_override: Optional[int] = Field(
        None, ge=1, le=100, description="Override horizon years"
    )

    # Control flags
    use_ai_evidence: bool = Field(
        default=True, description="Whether to use AI for evidence search"
    )
    save_result: bool = Field(
        default=True, description="Whether to save the result to database"
    )


class YearlyImpact(BaseModel):
    """Yearly breakdown of impact."""

    year: int
    cases_prevented: float
    hly_gained: float
    cumulative_hly: float
    ramp_up_factor: float


class EvidenceSource(BaseModel):
    """Evidence source information."""

    source: str
    finding: str
    efficacy_estimate: float
    confidence: str  # "high", "medium", "low"


class FieldProvenanceInfo(BaseModel):
    """Provenance information for a single baseline field."""

    provenance: str  # "gbd_api", "un_wpp_api", "static_fallback", "ai_estimated", "user_override", "default"
    confidence: str  # "high", "medium", "low"
    reasoning: Optional[str] = None


class SimulationResponse(BaseModel):
    """Response schema for simulation results."""

    # Identifiers
    simulation_id: UUID
    project_id: UUID

    # Parameters used
    parameters: SimulationParameters

    # Core results
    cases_prevented_per_year: float = Field(..., description="Cases prevented per year")
    total_hly_gained: float = Field(..., description="Total Healthy Life Years gained")
    dollar_value: float = Field(..., description="Total dollar value of impact")
    cost_per_hly: float = Field(..., description="Cost per Healthy Life Year")

    # Yearly breakdown (optional)
    yearly_impact: Optional[List[YearlyImpact]] = Field(
        None, description="Year-by-year impact breakdown"
    )

    # Evidence information
    evidence_summary: Optional[str] = Field(None, description="AI evidence summary")
    evidence_sources: Optional[List[EvidenceSource]] = Field(
        None, description="Evidence sources used"
    )

    # Data quality information
    data_sources: Dict[str, Any] = Field(
        default_factory=dict, description="Data sources used"
    )

    # Provenance tracking (new)
    field_provenance: Optional[Dict[str, str]] = Field(
        None, description="Per-field data source tracking"
    )
    field_confidence: Optional[Dict[str, str]] = Field(
        None, description="Per-field confidence levels"
    )
    field_reasoning: Optional[Dict[str, str]] = Field(
        None, description="Per-field reasoning/explanation"
    )
    field_sources: Optional[Dict[str, List[Dict[str, Any]]]] = Field(
        None, description="Per-field source references with URLs"
    )
    # Actual estimated values for each field (for display in UI)
    field_values: Optional[Dict[str, float]] = Field(
        None, description="Per-field estimated values (baseline_prevalence, disability_weight, etc.)"
    )
    ai_estimation_metadata: Optional[Dict[str, Any]] = Field(
        None, description="AI estimation metadata (model, caveats, etc.)"
    )
    requires_review: bool = Field(
        default=False, description="Whether any fields require expert review"
    )
    review_flags: Optional[List[str]] = Field(
        None, description="List of field names requiring review"
    )

    # Metadata
    created_at: datetime
    simulation_type: str = "prospective"

    class Config:
        from_attributes = True


class SimulationSummary(BaseModel):
    """Simplified summary of simulation results for quick reference."""

    project_name: str
    country: str
    intervention_type: str
    total_hly_gained: float
    cost_per_hly: float
    verdict: str  # "highly_cost_effective", "cost_effective", "moderately_cost_effective", "not_cost_effective"
    created_at: datetime


class ReferenceData(BaseModel):
    """Reference data endpoint response."""

    countries: List[str]
    intervention_types: List[Dict[str, Any]]
