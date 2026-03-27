"""IHME Global Burden of Disease API connector."""

import httpx
from typing import Optional

from app.config import get_settings
from app.connectors.base import (
    BaseDataConnector,
    BaselineData,
    DataNotFoundError,
    APIError,
)

settings = get_settings()


# Disease mapping from common names to GBD cause IDs
DISEASE_MAPPING = {
    "tobacco": "smoking",
    "tobacco-related": "smoking",
    "lung_cancer": "neo_lung",
    "copd": "resp_copd",
    "heart_disease": "cvd_ihd",
    "cardiovascular": "cvd",
    "hypertension": "cvd_htn",
    "salt": "cvd_htn",
    "stroke": "cvd_stroke",
    "diabetes": "t2_dm",
}

# Default disability weights by disease category
DEFAULT_DISABILITY_WEIGHTS = {
    "smoking": 0.32,
    "neo_lung": 0.45,
    "resp_copd": 0.28,
    "cvd_ihd": 0.26,
    "cvd": 0.26,
    "cvd_htn": 0.26,
    "cvd_stroke": 0.35,
    "t2_dm": 0.22,
}


class GBDConnector(BaseDataConnector):
    """Connector for IHME Global Burden of Disease API."""

    def __init__(self):
        self.base_url = settings.gbd_api_base_url
        self.api_key = settings.gbd_api_key
        self.timeout = settings.api_timeout_seconds

    def _normalize_disease(self, disease: str) -> str:
        """Normalize disease name to GBD cause ID."""
        disease_lower = disease.lower().replace(" ", "_").replace("-", "_")
        return DISEASE_MAPPING.get(disease_lower, disease_lower)

    def _normalize_country(self, country: str) -> str:
        """Normalize country name."""
        return country.lower().strip()

    async def is_available(self) -> bool:
        """Check if GBD API is available."""
        try:
            async with httpx.AsyncClient(timeout=5.0) as client:
                response = await client.get(f"{self.base_url}/api/v1/causes")
                return response.status_code == 200
        except Exception:
            return False

    async def get_prevalence(self, country: str, disease: str) -> float:
        """Get disease prevalence from GBD API.

        Note: In MVP, this returns estimated values. Full GBD API integration
        would require proper authentication and query parameters.
        """
        normalized_disease = self._normalize_disease(disease)
        normalized_country = self._normalize_country(country)

        # For MVP, we attempt the API call but expect it may not be available
        try:
            async with httpx.AsyncClient(timeout=self.timeout) as client:
                response = await client.get(
                    f"{self.base_url}/api/v1/prevalence",
                    params={
                        "location": normalized_country,
                        "cause": normalized_disease,
                        "year": 2021,
                    },
                    headers={"Authorization": f"Bearer {self.api_key}"} if self.api_key else {},
                )

                if response.status_code == 200:
                    data = response.json()
                    if data and "prevalence" in data:
                        return float(data["prevalence"])

                raise DataNotFoundError(f"Prevalence data not found for {country}/{disease}")

        except httpx.HTTPError as e:
            raise APIError(f"GBD API error: {str(e)}")
        except DataNotFoundError:
            raise
        except Exception as e:
            raise APIError(f"GBD API error: {str(e)}")

    async def get_disability_weight(self, disease: str) -> float:
        """Get disability weight from GBD data."""
        normalized_disease = self._normalize_disease(disease)

        # Use default weights for MVP (GBD provides standardized weights)
        if normalized_disease in DEFAULT_DISABILITY_WEIGHTS:
            return DEFAULT_DISABILITY_WEIGHTS[normalized_disease]

        # Try API call for non-standard diseases
        try:
            async with httpx.AsyncClient(timeout=self.timeout) as client:
                response = await client.get(
                    f"{self.base_url}/api/v1/disability-weights",
                    params={"cause": normalized_disease},
                )

                if response.status_code == 200:
                    data = response.json()
                    if data and "disability_weight" in data:
                        return float(data["disability_weight"])
        except Exception:
            pass

        raise DataNotFoundError(f"Disability weight not found for {disease}")

    async def get_population(self, country: str, age_min: int, age_max: int) -> int:
        """Get population data - delegates to UN WPP connector typically."""
        raise DataNotFoundError("Population data should be fetched from UN WPP connector")

    async def get_vsly(self, country: str) -> float:
        """Get VSLY - delegates to other sources or uses default."""
        raise DataNotFoundError("VSLY should be fetched from World Bank or fallback data")

    async def get_baseline_data(self, country: str, disease: str) -> BaselineData:
        """Get baseline data from GBD API.

        Note: This is a partial implementation for MVP.
        """
        prevalence = await self.get_prevalence(country, disease)
        disability_weight = await self.get_disability_weight(disease)

        # These would come from GBD in full implementation
        return BaselineData(
            country=country,
            disease=disease,
            baseline_prevalence=prevalence,
            disability_weight=disability_weight,
            average_years_with_disease=15.0,  # Default estimate
            vsly_usd=settings.vsly_default,
            default_efficacy=0.10,  # Conservative default
            data_source="gbd_api",
        )
