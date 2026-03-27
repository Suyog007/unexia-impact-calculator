"""Tests for data connectors."""

import pytest
import pytest_asyncio

from app.connectors.static import StaticConnector
from app.connectors.composite import CompositeDataConnector
from app.connectors.base import DataNotFoundError, BaselineData


class TestStaticConnector:
    """Tests for the static JSON fallback connector."""

    @pytest_asyncio.fixture
    async def connector(self):
        """Create a static connector instance."""
        return StaticConnector()

    @pytest.mark.asyncio
    async def test_is_available(self, connector):
        """Test that static connector is available."""
        assert await connector.is_available() is True

    @pytest.mark.asyncio
    async def test_get_prevalence_georgia_tobacco(self, connector):
        """Test getting prevalence for Georgia tobacco."""
        prevalence = await connector.get_prevalence("georgia", "tobacco")
        assert prevalence == 0.273

    @pytest.mark.asyncio
    async def test_get_prevalence_kenya_salt(self, connector):
        """Test getting prevalence for Kenya salt."""
        prevalence = await connector.get_prevalence("kenya", "salt")
        assert prevalence == 0.30

    @pytest.mark.asyncio
    async def test_get_prevalence_not_found(self, connector):
        """Test that unknown country/disease raises error."""
        with pytest.raises(DataNotFoundError):
            await connector.get_prevalence("unknown_country", "unknown_disease")

    @pytest.mark.asyncio
    async def test_get_disability_weight(self, connector):
        """Test getting disability weight."""
        dw = await connector.get_disability_weight("tobacco")
        assert dw == 0.32

    @pytest.mark.asyncio
    async def test_get_population_georgia(self, connector):
        """Test getting population for Georgia."""
        pop = await connector.get_population("georgia", 25, 64)
        # Georgia total is 3.7M, 55% in 25-64 age range
        expected = int(3700000 * 0.55)
        assert pop == expected

    @pytest.mark.asyncio
    async def test_get_vsly_georgia(self, connector):
        """Test getting VSLY for Georgia."""
        vsly = await connector.get_vsly("georgia")
        assert vsly == 85000

    @pytest.mark.asyncio
    async def test_get_vsly_kenya(self, connector):
        """Test getting VSLY for Kenya."""
        vsly = await connector.get_vsly("kenya")
        assert vsly == 42000

    @pytest.mark.asyncio
    async def test_get_baseline_data_georgia(self, connector):
        """Test getting complete baseline data for Georgia."""
        data = await connector.get_baseline_data("georgia", "tobacco")

        assert isinstance(data, BaselineData)
        assert data.country == "georgia"
        assert data.disease == "tobacco"
        assert data.baseline_prevalence == 0.273
        assert data.disability_weight == 0.32
        assert data.average_years_with_disease == 15
        assert data.vsly_usd == 85000
        assert data.default_efficacy == 0.10

    @pytest.mark.asyncio
    async def test_get_baseline_data_kenya(self, connector):
        """Test getting complete baseline data for Kenya."""
        data = await connector.get_baseline_data("kenya", "salt")

        assert isinstance(data, BaselineData)
        assert data.country == "kenya"
        assert data.disease == "salt"
        assert data.baseline_prevalence == 0.30
        assert data.disability_weight == 0.26
        assert data.vsly_usd == 42000


class TestCompositeConnector:
    """Tests for the composite data connector."""

    @pytest_asyncio.fixture
    async def connector(self):
        """Create a composite connector instance (fallback only mode)."""
        connector = CompositeDataConnector()
        connector.use_fallback_only = True
        return connector

    @pytest.mark.asyncio
    async def test_is_available(self, connector):
        """Test that composite connector is available."""
        assert await connector.is_available() is True

    @pytest.mark.asyncio
    async def test_get_prevalence_falls_back(self, connector):
        """Test that composite connector falls back to static data."""
        prevalence = await connector.get_prevalence("georgia", "tobacco")
        assert prevalence == 0.273

    @pytest.mark.asyncio
    async def test_get_baseline_data(self, connector):
        """Test getting complete baseline data."""
        data = await connector.get_baseline_data("georgia", "tobacco")

        assert isinstance(data, BaselineData)
        assert data.baseline_prevalence == 0.273
        assert data.disability_weight == 0.32

    @pytest.mark.asyncio
    async def test_check_data_availability(self, connector):
        """Test checking data availability."""
        availability = await connector.check_data_availability("georgia", "tobacco")

        assert availability["country"] == "georgia"
        assert availability["disease"] == "tobacco"
        assert availability["sources"]["static_fallback"] is True
        assert availability["complete"] is True

    @pytest.mark.asyncio
    async def test_get_population_data(self, connector):
        """Test getting population data."""
        pop_data = await connector.get_population_data("georgia", 25, 64)

        assert pop_data.country == "georgia"
        assert pop_data.age_min == 25
        assert pop_data.age_max == 64
        assert pop_data.total_population > 0
        assert pop_data.life_expectancy > 0
