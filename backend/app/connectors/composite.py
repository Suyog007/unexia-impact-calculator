"""Composite data connector that orchestrates multiple data sources with fallback."""

import logging
from typing import Optional, List, Dict, Any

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

settings = get_settings()
logger = logging.getLogger(__name__)


class CompositeDataConnector(BaseDataConnector):
    """Composite connector that tries multiple sources with fallback logic.

    Order of precedence:
    1. GBD API (most authoritative for disease data)
    2. UN WPP API (most authoritative for population data)
    3. Static JSON fallback (verified examples)
    """

    def __init__(self):
        self.gbd_connector = GBDConnector()
        self.un_connector = UNWPPConnector()
        self.static_connector = StaticConnector()
        self.use_fallback_only = settings.use_fallback_only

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

    async def get_baseline_data(self, country: str, disease: str) -> BaselineData:
        """Get complete baseline data with composite fallback logic.

        This method assembles baseline data from multiple sources,
        preferring authoritative sources where available.
        """
        logger.info(f"📊 Fetching baseline data for {country}/{disease}...")
        data_sources = []

        # Try to get complete data from static first (most reliable for MVP)
        if self.use_fallback_only:
            try:
                result = await self.static_connector.get_baseline_data(country, disease)
                logger.info(f"✅ Got baseline data from fallback for {country}/{disease}")
                return result
            except DataNotFoundError:
                pass

        # Assemble from multiple sources
        prevalence = None
        disability_weight = None
        vsly = None

        # Get prevalence
        try:
            prevalence = await self.get_prevalence(country, disease)
            data_sources.append("prevalence_found")
        except DataNotFoundError:
            pass

        # Get disability weight
        try:
            disability_weight = await self.get_disability_weight(disease)
            data_sources.append("disability_weight_found")
        except DataNotFoundError:
            pass

        # Get VSLY
        try:
            vsly = await self.get_vsly(country)
            data_sources.append("vsly_found")
        except DataNotFoundError:
            vsly = settings.vsly_default

        # If we're missing critical data, try static fallback
        if prevalence is None or disability_weight is None:
            try:
                static_data = await self.static_connector.get_baseline_data(country, disease)
                if prevalence is None:
                    prevalence = static_data.baseline_prevalence
                if disability_weight is None:
                    disability_weight = static_data.disability_weight

                logger.info(f"✅ Assembled baseline data for {country}/{disease} using fallback")
                return BaselineData(
                    country=country,
                    disease=disease,
                    baseline_prevalence=prevalence,
                    disability_weight=disability_weight,
                    average_years_with_disease=static_data.average_years_with_disease,
                    vsly_usd=vsly or static_data.vsly_usd,
                    default_efficacy=static_data.default_efficacy,
                    data_source=f"composite:{','.join(data_sources)}",
                    incidence_rate=static_data.incidence_rate,
                    remission_rate=static_data.remission_rate,
                    mortality_relative_risk=static_data.mortality_relative_risk,
                )
            except DataNotFoundError:
                raise DataNotFoundError(
                    f"❌ Could not assemble baseline data for {country}/{disease}. "
                    f"Missing required fields."
                )

        # Return assembled data with defaults for missing fields
        logger.info(f"✅ Assembled baseline data for {country}/{disease} from APIs")
        return BaselineData(
            country=country,
            disease=disease,
            baseline_prevalence=prevalence,
            disability_weight=disability_weight,
            average_years_with_disease=15.0,  # Default
            vsly_usd=vsly,
            default_efficacy=0.10,  # Conservative default
            data_source=f"composite:{','.join(data_sources)}",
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
        """Check which data sources have data for the given country/disease."""
        availability = {
            "country": country,
            "disease": disease,
            "sources": {},
            "complete": False,
        }

        # Check GBD
        try:
            await self.gbd_connector.get_prevalence(country, disease)
            availability["sources"]["gbd_prevalence"] = True
        except Exception:
            availability["sources"]["gbd_prevalence"] = False

        # Check UN WPP
        try:
            await self.un_connector.get_population(country, 25, 64)
            availability["sources"]["un_population"] = True
        except Exception:
            availability["sources"]["un_population"] = False

        # Check static fallback
        try:
            await self.static_connector.get_baseline_data(country, disease)
            availability["sources"]["static_fallback"] = True
        except Exception:
            availability["sources"]["static_fallback"] = False

        # Determine if complete data is available
        availability["complete"] = (
            (availability["sources"]["gbd_prevalence"] or availability["sources"]["static_fallback"])
            and (availability["sources"]["un_population"] or availability["sources"]["static_fallback"])
        )

        return availability
