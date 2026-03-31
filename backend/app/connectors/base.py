"""Abstract base class for data connectors."""

from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from typing import Optional, Dict, List, Any


class DataNotFoundError(Exception):
    """Raised when requested data is not found in any source."""
    pass


class APIError(Exception):
    """Raised when an API call fails."""
    pass


@dataclass
class BaselineData:
    """Container for baseline health data with provenance tracking."""

    country: str
    disease: str
    baseline_prevalence: float
    disability_weight: float
    average_years_with_disease: float
    vsly_usd: float
    default_efficacy: float
    data_source: str

    # Optional detailed parameters
    incidence_rate: Optional[float] = None
    remission_rate: Optional[float] = None
    mortality_relative_risk: Optional[float] = None

    # Provenance tracking per field (field_name -> source type)
    # Values: "gbd_api", "un_wpp_api", "static_fallback", "ai_estimated", "user_override", "default"
    field_provenance: Optional[Dict[str, str]] = None

    # Confidence tracking per field (field_name -> "high"/"medium"/"low")
    field_confidence: Optional[Dict[str, str]] = None

    # Reasoning/explanation per field (field_name -> reasoning text)
    field_reasoning: Optional[Dict[str, str]] = None

    # Sources per field with URLs (field_name -> list of {name, url, type})
    field_sources: Optional[Dict[str, List[Dict[str, Any]]]] = None

    # AI estimation metadata (if any fields came from AI)
    ai_estimation_metadata: Optional[Dict[str, Any]] = None

    # Review flags
    requires_review: bool = False
    review_flags: Optional[List[str]] = None  # List of field names requiring review

    def get_provenance_summary(self) -> Dict[str, Any]:
        """Get a summary of data provenance for reporting."""
        return {
            "data_source": self.data_source,
            "field_provenance": self.field_provenance or {},
            "field_confidence": self.field_confidence or {},
            "requires_review": self.requires_review,
            "review_flags": self.review_flags or [],
            "has_ai_estimates": bool(
                self.field_provenance
                and "ai_estimated" in self.field_provenance.values()
            ),
        }

    def get_fields_by_provenance(self, provenance_type: str) -> List[str]:
        """Get list of field names that came from a specific provenance type."""
        if not self.field_provenance:
            return []
        return [
            field_name
            for field_name, source in self.field_provenance.items()
            if source == provenance_type
        ]


@dataclass
class PopulationData:
    """Container for population data."""

    country: str
    age_min: int
    age_max: int
    total_population: int
    life_expectancy: float
    data_source: str


class BaseDataConnector(ABC):
    """Abstract base class for all data connectors."""

    @abstractmethod
    async def get_prevalence(self, country: str, disease: str) -> float:
        """Get disease prevalence for a country.

        Args:
            country: Country name or ISO code
            disease: Disease identifier

        Returns:
            Prevalence as a decimal (e.g., 0.273 for 27.3%)
        """
        pass

    @abstractmethod
    async def get_disability_weight(self, disease: str) -> float:
        """Get disability weight for a disease.

        Args:
            disease: Disease identifier

        Returns:
            Disability weight (0-1 scale, where 1 is worst)
        """
        pass

    @abstractmethod
    async def get_population(self, country: str, age_min: int, age_max: int) -> int:
        """Get population count for a country and age range.

        Args:
            country: Country name or ISO code
            age_min: Minimum age
            age_max: Maximum age

        Returns:
            Population count
        """
        pass

    @abstractmethod
    async def get_vsly(self, country: str) -> float:
        """Get Value of Statistical Life Year for a country.

        Args:
            country: Country name or ISO code

        Returns:
            VSLY in USD
        """
        pass

    @abstractmethod
    async def get_baseline_data(self, country: str, disease: str) -> BaselineData:
        """Get complete baseline data for a country and disease.

        Args:
            country: Country name or ISO code
            disease: Disease identifier

        Returns:
            BaselineData object with all required parameters
        """
        pass

    @abstractmethod
    async def is_available(self) -> bool:
        """Check if the connector is available and responsive."""
        pass
