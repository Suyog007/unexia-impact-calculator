"""Composite data connector that uses AI for baseline data estimation."""

import logging
from typing import Optional, List, Dict, Any, TYPE_CHECKING

from app.config import get_settings
from app.connectors.base import (
    BaseDataConnector,
    BaselineData,
    DataNotFoundError,
)

if TYPE_CHECKING:
    from app.services.ai_baseline import AIBaselineDataService

settings = get_settings()
logger = logging.getLogger(__name__)


class CompositeDataConnector(BaseDataConnector):
    """Connector that uses AI as the primary source for baseline data.

    AI-first approach:
    - LLM estimates ALL baseline parameters for any country/disease
    - Full provenance tracking for audit trail
    - No static fallback needed - AI works for any country
    """

    def __init__(self):
        self._ai_baseline_service: Optional["AIBaselineDataService"] = None
        self.use_ai_estimation = getattr(settings, "use_ai_baseline_estimation", True)

    def _get_ai_service(self) -> "AIBaselineDataService":
        """Lazy load AI baseline service to avoid circular imports."""
        if self._ai_baseline_service is None:
            from app.services.ai_baseline import get_ai_baseline_service
            self._ai_baseline_service = get_ai_baseline_service()
        return self._ai_baseline_service

    async def is_available(self) -> bool:
        """Check if AI estimation is available."""
        return self.use_ai_estimation

    async def get_prevalence(self, country: str, disease: str) -> float:
        """Get disease prevalence - delegates to get_baseline_data."""
        baseline = await self.get_baseline_data(country, disease)
        return baseline.baseline_prevalence

    async def get_disability_weight(self, disease: str) -> float:
        """Get disability weight - delegates to get_baseline_data."""
        baseline = await self.get_baseline_data("global", disease)
        return baseline.disability_weight

    async def get_population(self, country: str, age_min: int, age_max: int) -> int:
        """Not used - population comes from user form."""
        raise NotImplementedError("Population data comes from user form, not fetched.")

    async def get_vsly(self, country: str) -> float:
        """Get VSLY - delegates to get_baseline_data."""
        baseline = await self.get_baseline_data(country, "general")
        return baseline.vsly_usd

    async def get_baseline_data(
        self,
        country: str,
        disease: str,
        use_ai: bool = True,
        intervention_context: Optional[str] = None,
    ) -> BaselineData:
        """Get complete baseline data using AI.

        AI estimates all baseline parameters with full provenance tracking.
        Works for any country/disease combination.

        Args:
            country: Country name or ISO code
            disease: Disease identifier
            use_ai: Whether to use AI (should always be True)
            intervention_context: Optional context for AI estimation
        """
        logger.info(f"Fetching baseline data for {country}/{disease} using AI...")

        # Initialize provenance tracking
        field_provenance: Dict[str, str] = {}
        field_confidence: Dict[str, str] = {}
        field_reasoning: Dict[str, str] = {}
        field_sources: Dict[str, List[Dict[str, Any]]] = {}
        ai_metadata = None
        review_flags: List[str] = []

        if not use_ai or not self.use_ai_estimation:
            raise DataNotFoundError(
                "AI estimation is disabled but required for baseline data. "
                "Enable use_ai_baseline_estimation in settings."
            )

        try:
            logger.info(f"Using AI to estimate baseline parameters for {country}/{disease}")

            ai_service = self._get_ai_service()
            ai_result = await ai_service.estimate_baseline_data(
                country=country,
                disease=disease,
                intervention_details=intervention_context,
            )

            # Helper to extract sources as list of dicts
            def extract_sources(estimate) -> List[Dict[str, Any]]:
                return [s.to_dict() for s in estimate.sources] if estimate.sources else []

            # Extract all values from AI estimation
            prevalence = ai_result.baseline_prevalence.value
            field_provenance["baseline_prevalence"] = "ai_estimated"
            field_confidence["baseline_prevalence"] = ai_result.baseline_prevalence.confidence
            field_reasoning["baseline_prevalence"] = ai_result.baseline_prevalence.reasoning
            field_sources["baseline_prevalence"] = extract_sources(ai_result.baseline_prevalence)
            if ai_result.baseline_prevalence.requires_review:
                review_flags.append("baseline_prevalence")

            disability_weight = ai_result.disability_weight.value
            field_provenance["disability_weight"] = "ai_estimated"
            field_confidence["disability_weight"] = ai_result.disability_weight.confidence
            field_reasoning["disability_weight"] = ai_result.disability_weight.reasoning
            field_sources["disability_weight"] = extract_sources(ai_result.disability_weight)
            if ai_result.disability_weight.requires_review:
                review_flags.append("disability_weight")

            vsly = ai_result.vsly_usd.value
            field_provenance["vsly_usd"] = "ai_estimated"
            field_confidence["vsly_usd"] = ai_result.vsly_usd.confidence
            field_reasoning["vsly_usd"] = ai_result.vsly_usd.reasoning
            field_sources["vsly_usd"] = extract_sources(ai_result.vsly_usd)
            if ai_result.vsly_usd.requires_review:
                review_flags.append("vsly_usd")

            average_years = ai_result.average_years_with_disease.value
            field_provenance["average_years_with_disease"] = "ai_estimated"
            field_confidence["average_years_with_disease"] = ai_result.average_years_with_disease.confidence
            field_reasoning["average_years_with_disease"] = ai_result.average_years_with_disease.reasoning
            field_sources["average_years_with_disease"] = extract_sources(ai_result.average_years_with_disease)
            if ai_result.average_years_with_disease.requires_review:
                review_flags.append("average_years_with_disease")

            incidence_rate = ai_result.incidence_rate.value
            field_provenance["incidence_rate"] = "ai_estimated"
            field_confidence["incidence_rate"] = ai_result.incidence_rate.confidence
            field_reasoning["incidence_rate"] = ai_result.incidence_rate.reasoning
            field_sources["incidence_rate"] = extract_sources(ai_result.incidence_rate)
            if ai_result.incidence_rate.requires_review:
                review_flags.append("incidence_rate")

            remission_rate = ai_result.remission_rate.value
            field_provenance["remission_rate"] = "ai_estimated"
            field_confidence["remission_rate"] = ai_result.remission_rate.confidence
            field_reasoning["remission_rate"] = ai_result.remission_rate.reasoning
            field_sources["remission_rate"] = extract_sources(ai_result.remission_rate)
            if ai_result.remission_rate.requires_review:
                review_flags.append("remission_rate")

            mortality_rr = ai_result.mortality_relative_risk.value
            field_provenance["mortality_relative_risk"] = "ai_estimated"
            field_confidence["mortality_relative_risk"] = ai_result.mortality_relative_risk.confidence
            field_reasoning["mortality_relative_risk"] = ai_result.mortality_relative_risk.reasoning
            field_sources["mortality_relative_risk"] = extract_sources(ai_result.mortality_relative_risk)
            if ai_result.mortality_relative_risk.requires_review:
                review_flags.append("mortality_relative_risk")

            # Default efficacy (conservative estimate)
            default_efficacy = 0.10
            field_provenance["default_efficacy"] = "ai_estimated"
            field_confidence["default_efficacy"] = "medium"

            # Store AI metadata
            ai_metadata = ai_result.get_metadata()

            logger.info(
                f"AI estimation complete for {country}/{disease}: "
                f"confidence={ai_result.overall_confidence}, "
                f"fields_requiring_review={review_flags}"
            )

            # Determine if review is required
            requires_review = len(review_flags) > 0

            return BaselineData(
                country=country,
                disease=disease,
                baseline_prevalence=prevalence,
                disability_weight=disability_weight,
                average_years_with_disease=average_years,
                vsly_usd=vsly,
                default_efficacy=default_efficacy,
                data_source="ai_estimated",
                incidence_rate=incidence_rate,
                remission_rate=remission_rate,
                mortality_relative_risk=mortality_rr,
                field_provenance=field_provenance,
                field_confidence=field_confidence,
                field_reasoning=field_reasoning,
                field_sources=field_sources,
                ai_estimation_metadata=ai_metadata,
                requires_review=requires_review,
                review_flags=review_flags if review_flags else None,
            )

        except Exception as e:
            logger.error(f"AI estimation failed: {e}")
            raise DataNotFoundError(
                f"Could not get baseline data for {country}/{disease}. "
                f"AI estimation failed: {str(e)}"
            )

    async def check_data_availability(self, country: str, disease: str) -> Dict[str, Any]:
        """Check data availability - AI works for any country/disease."""
        return {
            "country": country,
            "disease": disease,
            "sources": {
                "ai_estimation": self.use_ai_estimation,
            },
            "complete": self.use_ai_estimation,
            "ai_is_primary": True,
        }
