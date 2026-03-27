"""Static JSON fallback data connector."""

import json
from pathlib import Path
from typing import Dict, Any, Optional

from app.connectors.base import (
    BaseDataConnector,
    BaselineData,
    PopulationData,
    DataNotFoundError,
)


class StaticConnector(BaseDataConnector):
    """Connector for static JSON fallback data."""

    def __init__(self, data_path: Optional[str] = None):
        if data_path is None:
            # Default path relative to project root
            self.data_path = Path(__file__).parent.parent.parent / "data" / "fallback_data.json"
        else:
            self.data_path = Path(data_path)

        self._data: Optional[Dict[str, Any]] = None

    def _load_data(self) -> Dict[str, Any]:
        """Load fallback data from JSON file."""
        if self._data is None:
            if not self.data_path.exists():
                raise DataNotFoundError(f"Fallback data file not found: {self.data_path}")

            with open(self.data_path, "r") as f:
                self._data = json.load(f)

        return self._data

    def _normalize_key(self, key: str) -> str:
        """Normalize a key for lookup."""
        normalized = key.lower().strip().replace("-", "_").replace(" ", "_")

        # Country code to name mapping
        country_aliases = {
            "ke": "kenya",
            "ken": "kenya",
            "in": "india",
            "ind": "india",
            "ge": "georgia",
            "geo": "georgia",
            "us": "united_states",
            "usa": "united_states",
            "gb": "united_kingdom",
            "gbr": "united_kingdom",
            "uk": "united_kingdom",
        }

        return country_aliases.get(normalized, normalized)

    def _get_disease_data(self, country: str, disease: str) -> Dict[str, Any]:
        """Get disease-specific data for a country."""
        data = self._load_data()
        country_key = self._normalize_key(country)
        disease_key = self._normalize_key(disease)

        # Try exact match first
        if country_key in data and disease_key in data[country_key]:
            return data[country_key][disease_key]

        # Try alternative disease mappings (health_area values from form → fallback keys)
        disease_aliases = {
            # Tobacco aliases
            "tobacco_related": "tobacco",
            "smoking": "tobacco",
            "ncd_tobacco": "tobacco",
            # Cardiovascular aliases
            "cvd": "cardiovascular",
            "heart_disease": "cardiovascular",
            "ncd_cvd": "cardiovascular",
            # Salt/hypertension aliases
            "hypertension": "salt",
            "htn": "salt",
            "diet": "salt",
            "ncd_diet": "salt",
            # Alcohol aliases
            "alcohol": "cardiovascular",  # map to cardiovascular for now
            "ncd_alcohol": "cardiovascular",
            # Physical activity
            "physical": "cardiovascular",
            "ncd_physical": "cardiovascular",
            # Diabetes
            "diabetes": "diabetes",
            "ncd_diabetes": "diabetes",
            # Cancer
            "cancer": "tobacco",  # many cancers tobacco-related
            "ncd_cancer": "tobacco",
            # Respiratory
            "crd": "tobacco",
            "ncd_crd": "tobacco",
            # Mental health
            "mental": "cardiovascular",
            "ncd_mental": "cardiovascular",
            # Global health diseases
            "tuberculosis": "tb",
            "hiv_aids": "hiv",
            "mch": "cardiovascular",  # maternal child health
            "nutrition": "cardiovascular",
            "uhc": "cardiovascular",
        }

        alt_disease = disease_aliases.get(disease_key, disease_key)

        # Try country-specific with alias
        if country_key in data and alt_disease in data[country_key]:
            return data[country_key][alt_disease]

        # Try global defaults
        if "global_defaults" in data:
            if disease_key in data["global_defaults"]:
                return data["global_defaults"][disease_key]
            if alt_disease in data["global_defaults"]:
                return data["global_defaults"][alt_disease]

        raise DataNotFoundError(f"No fallback data for {country}/{disease}")

    async def is_available(self) -> bool:
        """Check if fallback data is available."""
        try:
            self._load_data()
            return True
        except Exception:
            return False

    async def get_prevalence(self, country: str, disease: str) -> float:
        """Get disease prevalence from fallback data."""
        disease_data = self._get_disease_data(country, disease)
        return float(disease_data["baseline_prevalence"])

    async def get_disability_weight(self, disease: str) -> float:
        """Get disability weight from fallback data."""
        data = self._load_data()
        disease_key = self._normalize_key(disease)

        # Search all countries for the disease
        for country_data in data.values():
            if isinstance(country_data, dict):
                if disease_key in country_data:
                    return float(country_data[disease_key]["disability_weight"])

                # Check aliases
                for key, value in country_data.items():
                    if isinstance(value, dict) and "disability_weight" in value:
                        if disease_key in key or key in disease_key:
                            return float(value["disability_weight"])

        # Return default
        return float(data.get("default_values", {}).get("disability_weight", 0.28))

    async def get_population(self, country: str, age_min: int, age_max: int) -> int:
        """Get population from fallback data."""
        data = self._load_data()
        country_key = self._normalize_key(country)

        if "population" not in data or country_key not in data["population"]:
            raise DataNotFoundError(f"No population data for {country}")

        pop_data = data["population"][country_key]
        total = pop_data["total"]
        age_dist = pop_data.get("age_distribution", {})

        # Calculate approximate population for age range
        if age_min >= 25 and age_max <= 64:
            return int(total * age_dist.get("25-64", 0.5))
        elif age_min >= 15 and age_max <= 24:
            return int(total * age_dist.get("15-24", 0.15))
        elif age_min >= 0 and age_max <= 14:
            return int(total * age_dist.get("0-14", 0.25))
        elif age_min >= 65:
            return int(total * age_dist.get("65+", 0.10))
        else:
            # Rough approximation for other ranges
            age_span = age_max - age_min
            total_span = 100
            return int(total * (age_span / total_span))

    async def get_vsly(self, country: str) -> float:
        """Get VSLY from fallback data."""
        data = self._load_data()
        country_key = self._normalize_key(country)

        # Look for VSLY in any disease data for this country
        if country_key in data:
            for disease_data in data[country_key].values():
                if isinstance(disease_data, dict) and "vsly_usd" in disease_data:
                    return float(disease_data["vsly_usd"])

        # Return default
        return float(data.get("default_values", {}).get("vsly_usd", 50000))

    async def get_baseline_data(self, country: str, disease: str) -> BaselineData:
        """Get complete baseline data from fallback."""
        disease_data = self._get_disease_data(country, disease)

        return BaselineData(
            country=country,
            disease=disease,
            baseline_prevalence=float(disease_data["baseline_prevalence"]),
            disability_weight=float(disease_data["disability_weight"]),
            average_years_with_disease=float(disease_data["average_years_with_disease"]),
            vsly_usd=float(disease_data["vsly_usd"]),
            default_efficacy=float(disease_data["default_efficacy"]),
            data_source=disease_data.get("data_source", "fallback_json"),
            incidence_rate=disease_data.get("incidence_rate"),
            remission_rate=disease_data.get("remission_rate"),
            mortality_relative_risk=disease_data.get("mortality_relative_risk"),
        )

    async def get_population_data(self, country: str, age_min: int, age_max: int) -> PopulationData:
        """Get comprehensive population data from fallback."""
        data = self._load_data()
        country_key = self._normalize_key(country)

        if "population" not in data or country_key not in data["population"]:
            raise DataNotFoundError(f"No population data for {country}")

        pop_data = data["population"][country_key]
        population = await self.get_population(country, age_min, age_max)

        return PopulationData(
            country=country,
            age_min=age_min,
            age_max=age_max,
            total_population=population,
            life_expectancy=float(pop_data.get("life_expectancy", 70.0)),
            data_source=pop_data.get("data_source", "fallback_json"),
        )
