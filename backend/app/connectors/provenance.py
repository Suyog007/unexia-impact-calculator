"""Data structures for tracking data provenance and AI estimation results."""

from dataclasses import dataclass, field
from typing import Optional, List, Dict, Any, Tuple
from enum import Enum
from datetime import datetime


class DataProvenance(Enum):
    """Source type for a data value."""

    GBD_API = "gbd_api"
    UN_WPP_API = "un_wpp_api"
    STATIC_FALLBACK = "static_fallback"
    AI_ESTIMATED = "ai_estimated"
    USER_OVERRIDE = "user_override"
    DEFAULT = "default"


@dataclass
class SourceReference:
    """A reference to a data source with optional URL."""

    name: str
    url: Optional[str] = None
    source_type: Optional[str] = None  # who, gbd, survey, study, report, database, etc.

    def to_dict(self) -> Dict[str, Any]:
        return {
            "name": self.name,
            "url": self.url,
            "type": self.source_type,
        }

    @classmethod
    def from_dict(cls, data: Any) -> "SourceReference":
        """Create from dictionary or string."""
        if isinstance(data, str):
            return cls(name=data)
        return cls(
            name=data.get("name", "Unknown"),
            url=data.get("url"),
            source_type=data.get("type"),
        )


@dataclass
class FieldEstimate:
    """Individual field with provenance and confidence tracking."""

    value: float
    provenance: DataProvenance
    confidence: str  # "high", "medium", "low"
    reasoning: Optional[str] = None
    sources: List[SourceReference] = field(default_factory=list)
    caveats: List[str] = field(default_factory=list)
    bounds: Optional[Tuple[float, float]] = None  # (lower, upper)
    requires_review: bool = False

    def to_dict(self) -> Dict[str, Any]:
        """Convert to dictionary for JSON serialization."""
        return {
            "value": self.value,
            "provenance": self.provenance.value,
            "confidence": self.confidence,
            "reasoning": self.reasoning,
            "sources": [s.to_dict() for s in self.sources],
            "caveats": self.caveats,
            "bounds": list(self.bounds) if self.bounds else None,
            "requires_review": self.requires_review,
        }

    @classmethod
    def from_dict(cls, data: Dict[str, Any]) -> "FieldEstimate":
        """Create from dictionary."""
        raw_sources = data.get("sources", [])
        sources = [SourceReference.from_dict(s) for s in raw_sources]

        return cls(
            value=data["value"],
            provenance=DataProvenance(data["provenance"]),
            confidence=data["confidence"],
            reasoning=data.get("reasoning"),
            sources=sources,
            caveats=data.get("caveats", []),
            bounds=tuple(data["bounds"]) if data.get("bounds") else None,
            requires_review=data.get("requires_review", False),
        )


@dataclass
class AIEstimationResult:
    """Complete result from AI baseline estimation."""

    # Core epidemiological parameters
    baseline_prevalence: FieldEstimate
    disability_weight: FieldEstimate
    incidence_rate: FieldEstimate
    remission_rate: FieldEstimate
    mortality_relative_risk: FieldEstimate
    average_years_with_disease: FieldEstimate
    vsly_usd: FieldEstimate

    # Context
    country: str
    disease: str
    intervention_context: Optional[str] = None

    # Audit trail
    raw_llm_response: Optional[str] = None
    model_used: Optional[str] = None
    timestamp: Optional[str] = None
    overall_confidence: str = "medium"
    overall_caveats: List[str] = field(default_factory=list)
    recommendations: List[str] = field(default_factory=list)

    def __post_init__(self):
        """Set timestamp if not provided."""
        if self.timestamp is None:
            self.timestamp = datetime.utcnow().isoformat()

    def get_fields_requiring_review(self) -> List[str]:
        """Return field names that are flagged for user review."""
        fields = []
        field_names = [
            "baseline_prevalence",
            "disability_weight",
            "incidence_rate",
            "remission_rate",
            "mortality_relative_risk",
            "average_years_with_disease",
            "vsly_usd",
        ]
        for field_name in field_names:
            estimate = getattr(self, field_name)
            if estimate.requires_review:
                fields.append(field_name)
        return fields

    def get_ai_estimated_fields(self) -> List[str]:
        """Return field names that were estimated by AI."""
        fields = []
        field_names = [
            "baseline_prevalence",
            "disability_weight",
            "incidence_rate",
            "remission_rate",
            "mortality_relative_risk",
            "average_years_with_disease",
            "vsly_usd",
        ]
        for field_name in field_names:
            estimate = getattr(self, field_name)
            if estimate.provenance == DataProvenance.AI_ESTIMATED:
                fields.append(field_name)
        return fields

    def to_dict(self) -> Dict[str, Any]:
        """Convert to dictionary for JSON serialization."""
        return {
            "baseline_prevalence": self.baseline_prevalence.to_dict(),
            "disability_weight": self.disability_weight.to_dict(),
            "incidence_rate": self.incidence_rate.to_dict(),
            "remission_rate": self.remission_rate.to_dict(),
            "mortality_relative_risk": self.mortality_relative_risk.to_dict(),
            "average_years_with_disease": self.average_years_with_disease.to_dict(),
            "vsly_usd": self.vsly_usd.to_dict(),
            "country": self.country,
            "disease": self.disease,
            "intervention_context": self.intervention_context,
            "model_used": self.model_used,
            "timestamp": self.timestamp,
            "overall_confidence": self.overall_confidence,
            "overall_caveats": self.overall_caveats,
            "recommendations": self.recommendations,
            "fields_requiring_review": self.get_fields_requiring_review(),
            "ai_estimated_fields": self.get_ai_estimated_fields(),
        }

    def get_metadata(self) -> Dict[str, Any]:
        """Get metadata for storage in simulation result."""
        return {
            "model_used": self.model_used,
            "timestamp": self.timestamp,
            "overall_confidence": self.overall_confidence,
            "overall_caveats": self.overall_caveats,
            "recommendations": self.recommendations,
            "fields_requiring_review": self.get_fields_requiring_review(),
            "ai_estimated_fields": self.get_ai_estimated_fields(),
        }


# Conservative bounds for each parameter type
PARAMETER_BOUNDS: Dict[str, Tuple[float, float]] = {
    "baseline_prevalence": (0.001, 0.80),  # 0.1% to 80%
    "disability_weight": (0.01, 0.95),  # 0.01 to 0.95 (GBD standard range)
    "incidence_rate": (0.0001, 0.20),  # 0.01% to 20% annual incidence
    "remission_rate": (0.0, 0.50),  # 0% to 50% annual remission
    "mortality_relative_risk": (1.0, 10.0),  # 1.0 to 10.0 RR
    "average_years_with_disease": (1.0, 50.0),  # 1 to 50 years
    "vsly_usd": (5000, 500000),  # $5K to $500K
}


# Default values for each parameter (conservative estimates)
PARAMETER_DEFAULTS: Dict[str, float] = {
    "baseline_prevalence": 0.10,
    "disability_weight": 0.28,
    "incidence_rate": 0.02,
    "remission_rate": 0.05,
    "mortality_relative_risk": 1.5,
    "average_years_with_disease": 15.0,
    "vsly_usd": 50000,
}
