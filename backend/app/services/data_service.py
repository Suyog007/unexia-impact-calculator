"""High-level data service for orchestrating data fetching."""

import logging
from typing import Dict, Any, Optional
from dataclasses import dataclass

from app.connectors.composite import CompositeDataConnector
from app.connectors.base import BaselineData, PopulationData, DataNotFoundError

logger = logging.getLogger(__name__)


@dataclass
class ProjectData:
    """Complete data package for a project simulation."""

    baseline: BaselineData
    population: PopulationData
    target_population_size: int
    data_quality: Dict[str, Any]


class DataService:
    """Service for fetching and assembling project data."""

    def __init__(self):
        self.connector = CompositeDataConnector()

    async def get_project_data(
        self,
        country: str,
        disease: str,
        target_population_size: Optional[int] = None,
        age_min: int = 25,
        age_max: int = 64,
        use_ai: bool = True,
        intervention_context: Optional[str] = None,
    ) -> ProjectData:
        """Fetch all data needed for a project simulation.

        Args:
            country: Country name or ISO code
            disease: Disease identifier
            target_population_size: Override for target population (optional)
            age_min: Minimum age for population data
            age_max: Maximum age for population data
            use_ai: Whether to use AI for missing field estimation (default True)
            intervention_context: Optional context for AI estimation

        Returns:
            ProjectData with baseline health data and population data
        """
        logger.info(f"Fetching project data for {country}/{disease} (use_ai={use_ai})")

        # Get baseline health data with AI augmentation
        baseline = await self.connector.get_baseline_data(
            country, disease, use_ai=use_ai, intervention_context=intervention_context
        )
        logger.info(f"Baseline data: prevalence={baseline.baseline_prevalence}, "
                   f"dw={baseline.disability_weight}, vsly={baseline.vsly_usd}")

        # Get population data
        population = await self.connector.get_population_data(country, age_min, age_max)
        logger.info(f"Population data: total={population.total_population}, "
                   f"life_exp={population.life_expectancy}")

        # Calculate or use provided target population
        if target_population_size is None:
            # Estimate based on prevalence (for disease-specific interventions)
            target_population_size = int(population.total_population * baseline.baseline_prevalence)

        # Check data quality
        data_quality = await self.connector.check_data_availability(country, disease)

        return ProjectData(
            baseline=baseline,
            population=population,
            target_population_size=target_population_size,
            data_quality=data_quality,
        )

    async def get_baseline_data(self, country: str, disease: str) -> BaselineData:
        """Get baseline health data for a country and disease."""
        return await self.connector.get_baseline_data(country, disease)

    async def get_population_data(
        self,
        country: str,
        age_min: int = 25,
        age_max: int = 64,
    ) -> PopulationData:
        """Get population data for a country and age range."""
        return await self.connector.get_population_data(country, age_min, age_max)

    async def get_vsly(self, country: str) -> float:
        """Get Value of Statistical Life Year for a country."""
        return await self.connector.get_vsly(country)

    async def check_availability(self, country: str, disease: str) -> Dict[str, Any]:
        """Check data availability for a country and disease."""
        return await self.connector.check_data_availability(country, disease)

    async def check_data_availability(self, country: str, disease: str) -> Dict[str, Any]:
        """Check data availability for a country and disease (alias)."""
        return await self.connector.check_data_availability(country, disease)

    async def get_supported_countries(self) -> list:
        """Get list of countries with available data."""
        # For MVP, return countries in fallback data
        return ["georgia", "kenya", "india"]

    async def get_supported_interventions(self) -> list:
        """Get list of supported intervention types."""
        return [
            {
                "id": "tobacco_tax",
                "name": "Tobacco Tax",
                "disease_targets": ["tobacco", "cardiovascular"],
                "typical_efficacy_range": [0.08, 0.15],
            },
            {
                "id": "salt_reduction",
                "name": "Salt Reduction",
                "disease_targets": ["salt", "hypertension", "cardiovascular"],
                "typical_efficacy_range": [0.05, 0.12],
            },
            {
                "id": "screening",
                "name": "Health Screening",
                "disease_targets": ["cardiovascular", "diabetes"],
                "typical_efficacy_range": [0.10, 0.25],
            },
            {
                "id": "behavior_change",
                "name": "Behavior Change Campaign",
                "disease_targets": ["tobacco", "cardiovascular"],
                "typical_efficacy_range": [0.03, 0.08],
            },
        ]


# Singleton instance
_data_service: Optional[DataService] = None


def get_data_service() -> DataService:
    """Get or create the data service instance."""
    global _data_service
    if _data_service is None:
        _data_service = DataService()
    return _data_service
