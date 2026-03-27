"""SQLAlchemy database models."""

from datetime import datetime
from typing import Optional
import uuid

from sqlalchemy import Column, DateTime, Float, ForeignKey, Integer, String, Text, JSON, TypeDecorator, CHAR
from sqlalchemy.dialects.postgresql import UUID as PG_UUID
from sqlalchemy.orm import relationship

from app.db.database import Base


class GUID(TypeDecorator):
    """Platform-independent GUID type.

    Uses PostgreSQL's UUID type when available, otherwise uses CHAR(36).
    """

    impl = CHAR(36)
    cache_ok = True

    def load_dialect_impl(self, dialect):
        if dialect.name == "postgresql":
            return dialect.type_descriptor(PG_UUID(as_uuid=True))
        else:
            return dialect.type_descriptor(CHAR(36))

    def process_bind_param(self, value, dialect):
        if value is None:
            return value
        elif dialect.name == "postgresql":
            return value
        else:
            if isinstance(value, uuid.UUID):
                return str(value)
            else:
                return str(uuid.UUID(value))

    def process_result_value(self, value, dialect):
        if value is None:
            return value
        elif isinstance(value, uuid.UUID):
            return value
        else:
            return uuid.UUID(value)


class Project(Base):
    """Project model for storing health intervention projects."""

    __tablename__ = "projects"

    id = Column(GUID(), primary_key=True, default=uuid.uuid4)
    name = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)

    # Location and population
    country = Column(String(100), nullable=False)
    target_population_description = Column(String(255), nullable=False)
    target_population_size = Column(Integer, nullable=False)
    age_min = Column(Integer, nullable=False, default=0)
    age_max = Column(Integer, nullable=False, default=100)

    # Disease and intervention
    disease_focus = Column(String(255), nullable=False)
    intervention_type = Column(String(255), nullable=False)
    intervention_description = Column(Text, nullable=True)

    # Budget and timeline
    budget_usd = Column(Float, nullable=False)
    start_year = Column(Integer, nullable=False)
    end_year = Column(Integer, nullable=False)
    horizon_years = Column(Integer, nullable=False, default=100)

    # Coverage parameters
    coverage_rate = Column(Float, nullable=False, default=0.5)
    implementation_factor = Column(Float, nullable=False, default=0.8)

    # Metadata
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    simulations = relationship("SimulationResult", back_populates="project", cascade="all, delete-orphan")

    def __repr__(self) -> str:
        return f"<Project(id={self.id}, name={self.name}, country={self.country})>"


class SimulationResult(Base):
    """Simulation result model for storing impact calculations."""

    __tablename__ = "simulation_results"

    id = Column(GUID(), primary_key=True, default=uuid.uuid4)
    project_id = Column(GUID(), ForeignKey("projects.id"), nullable=False)

    # Input parameters used
    baseline_prevalence = Column(Float, nullable=False)
    disability_weight = Column(Float, nullable=False)
    efficacy = Column(Float, nullable=False)
    vsly_usd = Column(Float, nullable=False)

    # Coverage parameters
    coverage_rate = Column(Float, nullable=False)
    implementation_factor = Column(Float, nullable=False)
    adjusted_effect = Column(Float, nullable=False)

    # Calculated results
    cases_prevented_per_year = Column(Float, nullable=False)
    total_hly_gained = Column(Float, nullable=False)
    dollar_value = Column(Float, nullable=False)
    cost_per_hly = Column(Float, nullable=False)

    # Data sources used
    data_sources = Column(JSON, nullable=True)

    # Evidence from AI
    evidence_summary = Column(Text, nullable=True)
    evidence_sources = Column(JSON, nullable=True)

    # Metadata
    created_at = Column(DateTime, default=datetime.utcnow)
    simulation_type = Column(String(50), default="prospective")

    # Relationship
    project = relationship("Project", back_populates="simulations")

    def __repr__(self) -> str:
        return f"<SimulationResult(id={self.id}, project_id={self.project_id}, hly={self.total_hly_gained})>"
