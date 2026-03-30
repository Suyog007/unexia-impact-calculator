"""UN World Population Prospects API connector."""

import httpx
import logging
from typing import Optional, Dict, Any

from app.config import get_settings
from app.connectors.base import (
    BaseDataConnector,
    BaselineData,
    PopulationData,
    DataNotFoundError,
    APIError,
)

settings = get_settings()
logger = logging.getLogger(__name__)


# Country name to ISO3 code mapping (includes ISO2 codes)
COUNTRY_ISO3_MAPPING = {
    # Full names
    "georgia": "GEO",
    "kenya": "KEN",
    "india": "IND",
    # ISO2 codes
    "ke": "KEN",
    "in": "IND",
    "ge": "GEO",
    "united states": "USA",
    "china": "CHN",
    "brazil": "BRA",
    "nigeria": "NGA",
    "indonesia": "IDN",
    "pakistan": "PAK",
    "bangladesh": "BGD",
    "ethiopia": "ETH",
    "philippines": "PHL",
    "egypt": "EGY",
    "vietnam": "VNM",
    "turkey": "TUR",
    "iran": "IRN",
    "germany": "DEU",
    "thailand": "THA",
    "united kingdom": "GBR",
    "france": "FRA",
    "italy": "ITA",
    "south africa": "ZAF",
    "tanzania": "TZA",
    "myanmar": "MMR",
    "south korea": "KOR",
    "colombia": "COL",
    "spain": "ESP",
    "uganda": "UGA",
    "argentina": "ARG",
    "algeria": "DZA",
    "sudan": "SDN",
    "ukraine": "UKR",
    "iraq": "IRQ",
    "afghanistan": "AFG",
    "poland": "POL",
    "canada": "CAN",
    "morocco": "MAR",
    "saudi arabia": "SAU",
    "uzbekistan": "UZB",
    "peru": "PER",
    "angola": "AGO",
    "malaysia": "MYS",
    "mozambique": "MOZ",
    "ghana": "GHA",
    "yemen": "YEM",
    "nepal": "NPL",
    "venezuela": "VEN",
    "madagascar": "MDG",
    "cameroon": "CMR",
    "australia": "AUS",
    "niger": "NER",
    "taiwan": "TWN",
    "sri lanka": "LKA",
    "burkina faso": "BFA",
    "mali": "MLI",
    "romania": "ROU",
    "malawi": "MWI",
    "chile": "CHL",
    "kazakhstan": "KAZ",
    "zambia": "ZMB",
    "guatemala": "GTM",
    "ecuador": "ECU",
    "netherlands": "NLD",
    "syria": "SYR",
    "senegal": "SEN",
    "cambodia": "KHM",
    "chad": "TCD",
    "somalia": "SOM",
    "zimbabwe": "ZWE",
    "guinea": "GIN",
    "rwanda": "RWA",
    "benin": "BEN",
    "burundi": "BDI",
    "tunisia": "TUN",
    "belgium": "BEL",
    "bolivia": "BOL",
    "cuba": "CUB",
    "haiti": "HTI",
    "greece": "GRC",
    "czech republic": "CZE",
    "dominican republic": "DOM",
    "portugal": "PRT",
    "jordan": "JOR",
    "sweden": "SWE",
    "azerbaijan": "AZE",
    "hungary": "HUN",
    "honduras": "HND",
    "tajikistan": "TJK",
    "israel": "ISR",
    "austria": "AUT",
    "switzerland": "CHE",
    "papua new guinea": "PNG",
    "serbia": "SRB",
    "togo": "TGO",
    "sierra leone": "SLE",
    "hong kong": "HKG",
    "laos": "LAO",
    "paraguay": "PRY",
    "libya": "LBY",
    "nicaragua": "NIC",
    "el salvador": "SLV",
    "kyrgyzstan": "KGZ",
    "lebanon": "LBN",
    "singapore": "SGP",
    "denmark": "DNK",
    "finland": "FIN",
    "slovakia": "SVK",
    "norway": "NOR",
    "costa rica": "CRI",
    "ireland": "IRL",
    "central african republic": "CAF",
    "new zealand": "NZL",
    "mauritania": "MRT",
    "panama": "PAN",
    "kuwait": "KWT",
    "croatia": "HRV",
    "moldova": "MDA",
    "liberia": "LBR",
    "oman": "OMN",
    "bosnia and herzegovina": "BIH",
    "uruguay": "URY",
    "mongolia": "MNG",
    "armenia": "ARM",
    "albania": "ALB",
    "jamaica": "JAM",
    "lithuania": "LTU",
    "qatar": "QAT",
    "namibia": "NAM",
    "botswana": "BWA",
    "lesotho": "LSO",
    "gambia": "GMB",
    "gabon": "GAB",
    "slovenia": "SVN",
    "guinea-bissau": "GNB",
    "latvia": "LVA",
    "bahrain": "BHR",
    "trinidad and tobago": "TTO",
    "estonia": "EST",
    "eswatini": "SWZ",
    "mauritius": "MUS",
    "cyprus": "CYP",
    "fiji": "FJI",
    "djibouti": "DJI",
    "comoros": "COM",
    "bhutan": "BTN",
    "montenegro": "MNE",
    "luxembourg": "LUX",
    "suriname": "SUR",
    "maldives": "MDV",
    "malta": "MLT",
    "brunei": "BRN",
    "iceland": "ISL",
}


# Default VSLY values by country income level (World Bank derived)
DEFAULT_VSLY = {
    "GEO": 85000,  # Georgia
    "KEN": 42000,  # Kenya
    "IND": 35000,  # India
    "USA": 150000,
    "CHN": 55000,
    "DEFAULT_HIGH": 120000,
    "DEFAULT_UPPER_MIDDLE": 65000,
    "DEFAULT_LOWER_MIDDLE": 40000,
    "DEFAULT_LOW": 25000,
}


class UNWPPConnector(BaseDataConnector):
    """Connector for UN World Population Prospects API."""

    def __init__(self):
        self.base_url = settings.un_wpp_api_base_url
        self.api_key = settings.un_api_key
        self.timeout = settings.api_timeout_seconds

    def _normalize_country(self, country: str) -> str:
        """Convert country name to ISO3 code."""
        country_lower = country.lower().strip()
        return COUNTRY_ISO3_MAPPING.get(country_lower, country.upper()[:3])

    async def is_available(self) -> bool:
        """Check if UN WPP API is available."""
        try:
            async with httpx.AsyncClient(timeout=5.0) as client:
                response = await client.get(f"{self.base_url}/api/v1/locations")
                return response.status_code == 200
        except Exception:
            return False

    async def get_population(self, country: str, age_min: int, age_max: int) -> int:
        """Get population count from UN WPP API."""
        iso3 = self._normalize_country(country)
        url = f"{self.base_url}/api/v1/data/indicators/47/locations/{iso3}/start/2024/end/2024"

        logger.info(f"🌍 UN WPP: Fetching population for {country} (ISO3: {iso3}), age {age_min}-{age_max}")
        logger.debug(f"🌍 UN WPP URL: {url}")

        try:
            async with httpx.AsyncClient(timeout=self.timeout) as client:
                response = await client.get(
                    url,
                    params={
                        "ageStart": age_min,
                        "ageEnd": age_max,
                    },
                )

                logger.info(f"🌍 UN WPP Response: Status {response.status_code}")

                if response.status_code == 200:
                    data = response.json()
                    logger.debug(f"🌍 UN WPP Response data: {data}")

                    if data and "data" in data and len(data["data"]) > 0:
                        # Sum population across age groups
                        total = sum(item.get("value", 0) for item in data["data"])
                        population = int(total * 1000)  # UN data is in thousands
                        logger.info(f"✅ UN WPP: Got population {population:,} for {country}")
                        return population
                    else:
                        logger.warning(f"⚠️ UN WPP: Empty data array for {country}")

                logger.error(f"❌ UN WPP: Failed to get population for {country} (status: {response.status_code})")
                raise DataNotFoundError(f"Population data not found for {country}")

        except httpx.HTTPError as e:
            logger.error(f"❌ UN WPP HTTP Error: {str(e)}")
            raise APIError(f"UN WPP API error: {str(e)}")
        except DataNotFoundError:
            raise
        except Exception as e:
            logger.error(f"❌ UN WPP Unexpected Error: {str(e)}")
            raise APIError(f"UN WPP API error: {str(e)}")

    async def get_life_expectancy(self, country: str) -> float:
        """Get life expectancy from UN WPP API."""
        iso3 = self._normalize_country(country)
        url = f"{self.base_url}/api/v1/data/indicators/68/locations/{iso3}/start/2024/end/2024"

        logger.info(f"🌍 UN WPP: Fetching life expectancy for {country} (ISO3: {iso3})")
        logger.debug(f"🌍 UN WPP URL: {url}")

        try:
            async with httpx.AsyncClient(timeout=self.timeout) as client:
                response = await client.get(url)

                logger.info(f"🌍 UN WPP Response: Status {response.status_code}")

                if response.status_code == 200:
                    data = response.json()
                    logger.debug(f"🌍 UN WPP Response data: {data}")

                    if data and "data" in data and len(data["data"]) > 0:
                        life_exp = float(data["data"][0].get("value", 75.0))
                        logger.info(f"✅ UN WPP: Got life expectancy {life_exp} for {country}")
                        return life_exp
                    else:
                        logger.warning(f"⚠️ UN WPP: Empty data array for {country} life expectancy")

                logger.error(f"❌ UN WPP: Failed to get life expectancy for {country} (status: {response.status_code})")
                raise DataNotFoundError(f"Life expectancy not found for {country}")

        except httpx.HTTPError as e:
            raise APIError(f"UN WPP API error: {str(e)}")
        except DataNotFoundError:
            raise
        except Exception as e:
            raise APIError(f"UN WPP API error: {str(e)}")

    async def get_vsly(self, country: str) -> float:
        """Get VSLY for a country (derived from GDP per capita estimates)."""
        iso3 = self._normalize_country(country)

        logger.info(f"🌍 UN WPP: Getting VSLY for {country} (ISO3: {iso3})")

        # Use pre-defined values if available
        if iso3 in DEFAULT_VSLY:
            vsly = DEFAULT_VSLY[iso3]
            logger.info(f"✅ UN WPP: Using predefined VSLY ${vsly:,} for {country}")
            return vsly

        # Return default based on assumed income level
        vsly = DEFAULT_VSLY["DEFAULT_LOWER_MIDDLE"]
        logger.info(f"⚠️ UN WPP: Using default VSLY ${vsly:,} for {country} (not in predefined list)")
        return vsly

    async def get_prevalence(self, country: str, disease: str) -> float:
        """UN WPP doesn't provide prevalence data."""
        raise DataNotFoundError("Prevalence data should be fetched from GBD connector")

    async def get_disability_weight(self, disease: str) -> float:
        """UN WPP doesn't provide disability weight data."""
        raise DataNotFoundError("Disability weight should be fetched from GBD connector")

    async def get_baseline_data(self, country: str, disease: str) -> BaselineData:
        """UN WPP provides partial baseline data (population-related only)."""
        raise DataNotFoundError("Full baseline data should be fetched from composite connector")

    async def get_population_data(self, country: str, age_min: int, age_max: int) -> PopulationData:
        """Get comprehensive population data."""
        population = await self.get_population(country, age_min, age_max)
        life_expectancy = await self.get_life_expectancy(country)

        return PopulationData(
            country=country,
            age_min=age_min,
            age_max=age_max,
            total_population=population,
            life_expectancy=life_expectancy,
            data_source="un_wpp_api",
        )
