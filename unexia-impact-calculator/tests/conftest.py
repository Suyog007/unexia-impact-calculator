"""Pytest configuration and fixtures."""

import asyncio
import pytest
import pytest_asyncio
from typing import AsyncGenerator

from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine, async_sessionmaker

from app.db.database import Base
from app.db.models import Project, SimulationResult


# Test database URL (in-memory SQLite for tests)
TEST_DATABASE_URL = "sqlite+aiosqlite:///:memory:"


@pytest.fixture(scope="session")
def event_loop():
    """Create an event loop for the test session."""
    loop = asyncio.get_event_loop_policy().new_event_loop()
    yield loop
    loop.close()


@pytest_asyncio.fixture(scope="function")
async def test_engine():
    """Create a test database engine."""
    engine = create_async_engine(
        TEST_DATABASE_URL,
        echo=False,
        future=True,
    )

    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    yield engine

    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)

    await engine.dispose()


@pytest_asyncio.fixture(scope="function")
async def test_session(test_engine) -> AsyncGenerator[AsyncSession, None]:
    """Create a test database session."""
    async_session = async_sessionmaker(
        test_engine,
        class_=AsyncSession,
        expire_on_commit=False,
    )

    async with async_session() as session:
        yield session


@pytest_asyncio.fixture
async def sample_project(test_session: AsyncSession) -> Project:
    """Create a sample project for testing."""
    project = Project(
        name="Georgia Tobacco Tax Test",
        description="Test project for Georgia tobacco tax intervention",
        country="georgia",
        target_population_description="Adult smokers 25-64",
        target_population_size=450000,
        age_min=25,
        age_max=64,
        disease_focus="tobacco",
        intervention_type="tobacco_tax",
        intervention_description="Raise tobacco excise tax to 75% of retail price",
        budget_usd=1500000.0,
        start_year=2026,
        end_year=2030,
        horizon_years=100,
        coverage_rate=0.85,
        implementation_factor=0.90,
    )

    test_session.add(project)
    await test_session.flush()
    await test_session.refresh(project)

    return project


@pytest_asyncio.fixture
async def sample_kenya_project(test_session: AsyncSession) -> Project:
    """Create a sample Kenya salt reduction project for testing."""
    project = Project(
        name="Kenya Salt Reduction Test",
        description="Test project for Kenya salt reduction intervention",
        country="kenya",
        target_population_description="Adults with hypertension 30-79",
        target_population_size=3600000,
        age_min=30,
        age_max=79,
        disease_focus="salt",
        intervention_type="salt_reduction",
        intervention_description="Mandatory sodium limits in processed food",
        budget_usd=2100000.0,
        start_year=2026,
        end_year=2030,
        horizon_years=100,
        coverage_rate=0.60,
        implementation_factor=0.70,
    )

    test_session.add(project)
    await test_session.flush()
    await test_session.refresh(project)

    return project
