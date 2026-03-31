"""Composite data connector that orchestrates multiple data sources with fallback."""

import logging
from typing import Optional, List, Dict, Any, TYPE_CHECKING

from app.config import get_settings
from app.connectors.base import (
    BaseDataConnector,
    BaselineData,
    PopulationData,
    DataNotFoundError,
    APIError,
)
from app.connectors.gbd import GBDConnector
from app.connectors.un_wpp import UNWPPConnector
from app.connectors.static import StaticConnector

if TYPE_CHECKING:
    from app.services.ai_baseline import AIBaselineDataService
    from app.connectors.provenance import AIEstimationResult

settings = get_settings()
logger = logging.getLogger(__name__)


class CompositeDataConnector(BaseDataConnector):
    """Composite connector that uses AI as the primary source for baseline data.

    AI-first approach per Jeremy's guidance:
    - LLM is involved in ALL data acquisition steps
    - User can review and override AI-estimated values
    - Full provenance tracking for audit trail
    """

    def __init__(self):
        self.gbd_connector = GBDConnector()
        self.un_connector = UNWPPConnector()
        self.static_connector = StaticConnector()
        self.use_fallback_only = settings.use_fallback_only
        self._ai_baseline_service: Optional["AIBaselineDataService"] = None
        self.use_ai_estimation = getattr(settings, "use_ai_baseline_estimation", True)

    def _get_ai_service(self) -> "AIBaselineDataService":
        """Lazy load AI baseline service to avoid circular imports."""
        if self._ai_baseline_service is None:
            from app.services.ai_baseline import get_ai_baseline_service
            self._ai_baseline_service = get_ai_baseline_service()
        return self._ai_baseline_service

    async def is_available(self) -> bool:
        """Check if at least one data source is available."""
        if self.use_fallback_only:
            return await self.static_connector.is_available()

        gbd_available = await self.gbd_connector.is_available()
        un_available = await self.un_connector.is_available()
        static_available = await self.static_connector.is_available()

        return gbd_available or un_available or static_available

    async def get_prevalence(self, country: str, disease: str) -> float:
        """Get disease prevalence with fallback logic."""
        sources_tried = []

        if not self.use_fallback_only:
            # Try GBD first
            try:
                result = await self.gbd_connector.get_prevalence(country, disease)
                logger.info(f"✅ Got prevalence from GBD for {country}/{disease}: {result}")
                return result
            except (DataNotFoundError, APIError) as e:
                sources_tried.append(f"GBD: {str(e)}")
                logger.warning(f"⚠️ GBD failed, trying fallback...")

        # Fall back to static data
        try:
            result = await self.static_connector.get_prevalence(country, disease)
            logger.info(f"✅ Got prevalence from fallback for {country}/{disease}: {result}")
            return result
        except DataNotFoundError as e:
            sources_tried.append(f"Static: {str(e)}")

        raise DataNotFoundError(
            f"Could not find prevalence for {country}/{disease}. "
            f"Sources tried: {', '.join(sources_tried)}"
        )

    async def get_disability_weight(self, disease: str) -> float:
        """Get disability weight with fallback logic."""
        sources_tried = []

        if not self.use_fallback_only:
            # Try GBD first
            try:
                result = await self.gbd_connector.get_disability_weight(disease)
                logger.info(f"✅ Got disability weight from GBD for {disease}: {result}")
                return result
            except (DataNotFoundError, APIError) as e:
                sources_tried.append(f"GBD: {str(e)}")
                logger.warning(f"⚠️ GBD failed, trying fallback...")

        # Fall back to static data
        try:
            result = await self.static_connector.get_disability_weight(disease)
            logger.info(f"✅ Got disability weight from fallback for {disease}: {result}")
            return result
        except DataNotFoundError as e:
            sources_tried.append(f"Static: {str(e)}")

        raise DataNotFoundError(
            f"Could not find disability weight for {disease}. "
            f"Sources tried: {', '.join(sources_tried)}"
        )

    async def get_population(self, country: str, age_min: int, age_max: int) -> int:
        """Get population with fallback logic."""
        sources_tried = []

        if not self.use_fallback_only:
            # Try UN WPP first
            try:
                result = await self.un_connector.get_population(country, age_min, age_max)
                logger.info(f"✅ Got population from UN WPP for {country} ({age_min}-{age_max}): {result:,}")
                return result
            except (DataNotFoundError, APIError) as e:
                sources_tried.append(f"UN WPP: {str(e)}")
                logger.warning(f"⚠️ UN WPP failed, trying fallback...")

        # Fall back to static data
        try:
            result = await self.static_connector.get_population(country, age_min, age_max)
            logger.info(f"✅ Got population from fallback for {country} ({age_min}-{age_max}): {result:,}")
            return result
        except DataNotFoundError as e:
            sources_tried.append(f"Static: {str(e)}")

        raise DataNotFoundError(
            f"Could not find population for {country} ({age_min}-{age_max}). "
            f"Sources tried: {', '.join(sources_tried)}"
        )

    async def get_vsly(self, country: str) -> float:
        """Get VSLY with fallback logic."""
        sources_tried = []

        if not self.use_fallback_only:
            # Try UN connector (which has VSLY estimates)
            try:
                result = await self.un_connector.get_vsly(country)
                logger.info(f"✅ Got VSLY from UN for {country}: ${result:,}")
                return result
            except (DataNotFoundError, APIError) as e:
                sources_tried.append(f"UN: {str(e)}")
                logger.warning(f"⚠️ UN failed for VSLY, trying fallback...")

        # Fall back to static data
        try:
            result = await self.static_connector.get_vsly(country)
            logger.info(f"✅ Got VSLY from fallback for {country}: ${result:,}")
            return result
        except DataNotFoundError as e:
            sources_tried.append(f"Static: {str(e)}")

        # Final fallback to default
        logger.warning(f"⚠️ Using default VSLY for {country}: ${settings.vsly_default:,}")
        return settings.vsly_default

    async def get_baseline_data(
        self,
        country: str,
        disease: str,
        use_ai: bool = True,
        intervention_context: Optional[str] = None,
    ) -> BaselineData:
        """Get complete baseline data using AI as the primary source.

        Per Jeremy's guidance, LLM is involved in ALL data acquisition steps.
        AI estimates all baseline parameters with full provenance tracking,
        allowing user review and override.

        Args:
            country: Country name or ISO code
            disease: Disease identifier
            use_ai: Whether to use AI (should always be True per requirements)
            intervention_context: Optional context for AI estimation
        """
        logger.info(f"📊 Fetching baseline data for {country}/{disease} using AI-first approach...")

        # Initialize provenance tracking
        field_provenance: Dict[str, str] = {}
        field_confidence: Dict[str, str] = {}
        field_reasoning: Dict[str, str] = {}
        field_sources: Dict[str, List[Dict[str, Any]]] = {}
        ai_metadata = None
        review_flags: List[str] = []

        if not use_ai or not self.use_ai_estimation:
            raise DataNotFoundError(
                f"❌ AI estimation is disabled but required for baseline data. "
                f"Enable use_ai_baseline_estimation in settings."
            )

        try:
            logger.info(f"🤖 Using AI to estimate ALL baseline parameters for {country}/{disease}")

            ai_service = self._get_ai_service()
            ai_result = await ai_service.estimate_baseline_data(
                country=country,
                disease=disease,
                intervention_details=intervention_context,
            )

            # Extract all values from AI estimation
            # Helper to extract sources as list of dicts
            def extract_sources(estimate) -> List[Dict[str, Any]]:
                return [s.to_dict() for s in estimate.sources] if estimate.sources else []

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
                f"✅ AI estimation complete for {country}/{disease}: "
                f"confidence={ai_result.overall_confidence}, "
                f"fields_requiring_review={review_flags}"
            )

            # Debug: Log sources for verification
            logger.info(f"📚 Field sources captured: {list(field_sources.keys())}")
            for field_name, sources in field_sources.items():
                if sources:
                    logger.info(f"  - {field_name}: {len(sources)} sources")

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
            logger.error(f"❌ AI estimation failed: {e}")
            raise DataNotFoundError(
                f"❌ Could not get baseline data for {country}/{disease}. "
                f"AI estimation failed: {str(e)}"
            )

    async def get_population_data(self, country: str, age_min: int, age_max: int) -> PopulationData:
        """Get comprehensive population data with fallback."""
        sources_tried = []

        if not self.use_fallback_only:
            # Try UN WPP first
            try:
                result = await self.un_connector.get_population_data(country, age_min, age_max)
                logger.info(f"✅ Got population data from UN WPP for {country}")
                return result
            except (DataNotFoundError, APIError) as e:
                sources_tried.append(f"UN WPP: {str(e)}")
                logger.warning(f"⚠️ UN WPP failed, trying fallback...")

        # Fall back to static data
        try:
            result = await self.static_connector.get_population_data(country, age_min, age_max)
            logger.info(f"✅ Got population data from fallback for {country}")
            return result
        except DataNotFoundError as e:
            sources_tried.append(f"Static: {str(e)}")

        raise DataNotFoundError(
            f"Could not find population data for {country}. "
            f"Sources tried: {', '.join(sources_tried)}"
        )

    async def check_data_availability(self, country: str, disease: str) -> Dict[str, Any]:
        """Check data availability - AI is the primary source for baseline data."""
        availability = {
            "country": country,
            "disease": disease,
            "sources": {
                "ai_estimation": self.use_ai_estimation,
            },
            "complete": self.use_ai_estimation,
            "ai_is_primary": True,
        }

        # Check UN WPP for population data (still needed for population)
        try:
            await self.un_connector.get_population(country, 25, 64)
            availability["sources"]["un_population"] = True
        except Exception:
            availability["sources"]["un_population"] = False

        # Check static fallback for population
        try:
            await self.static_connector.get_population_data(country, 25, 64)
            availability["sources"]["static_population"] = True
        except Exception:
            availability["sources"]["static_population"] = False

        # Population is complete if UN or static is available
        has_population = (
            availability["sources"]["un_population"]
            or availability["sources"]["static_population"]
        )
        availability["complete"] = self.use_ai_estimation and has_population

        return availability
