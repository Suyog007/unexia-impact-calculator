"""Tests for data connectors."""

import pytest
import pytest_asyncio

from app.connectors.composite import CompositeDataConnector
from app.connectors.base import DataNotFoundError, BaselineData


class TestCompositeConnector:
    """Tests for the composite data connector (AI-based)."""

    @pytest_asyncio.fixture
    async def connector(self):
        """Create a composite connector instance."""
        return CompositeDataConnector()

    @pytest.mark.asyncio
    async def test_is_available(self, connector):
        """Test that composite connector is available when AI is enabled."""
        assert await connector.is_available() is True

    @pytest.mark.asyncio
    async def test_check_data_availability(self, connector):
        """Test checking data availability."""
        availability = await connector.check_data_availability("kenya", "tobacco")

        assert availability["country"] == "kenya"
        assert availability["disease"] == "tobacco"
        assert availability["sources"]["ai_estimation"] is True
        assert availability["ai_is_primary"] is True
