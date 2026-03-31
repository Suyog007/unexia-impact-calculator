"""SQLAlchemy database models."""

from datetime import datetime
from typing import Optional
import uuid

from sqlalchemy import Column, DateTime, Float, ForeignKey, Integer, String, Text, JSON, TypeDecorator, CHAR, Boolean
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
    status = Column(String(20), nullable=False, default="draft")

    # Section 1: Project Identity
    project_name = Column(String(255), nullable=False)
    project_id_custom = Column(String(100), nullable=True)  # User-defined project ID
    org = Column(String(255), nullable=True)
    country = Column(String(100), nullable=False)
    region = Column(String(255), nullable=True)
    funder = Column(String(100), nullable=True)
    lead_agency = Column(String(100), nullable=True)
    description = Column(Text, nullable=True)
    health_area = Column(String(100), nullable=True)
    impl_tier = Column(String(20), nullable=True)

    # Section 2: Target Population
    pop_size = Column(String(50), nullable=True)
    pop_reached = Column(String(50), nullable=True)
    age_min = Column(String(10), nullable=True)
    age_max = Column(String(10), nullable=True)
    sex_disag = Column(String(50), nullable=True)
    prevalence = Column(String(20), nullable=True)
    prev_source = Column(String(255), nullable=True)
    prev_year = Column(String(10), nullable=True)
    pop_desc = Column(Text, nullable=True)

    # Section 3: Intervention
    intervention_type = Column(String(100), nullable=True)
    who_class = Column(String(100), nullable=True)
    interventions = Column(Text, nullable=True)
    mechanism = Column(Text, nullable=True)
    param_changed = Column(String(50), nullable=True)
    effect_size = Column(String(20), nullable=True)
    effect_onset = Column(String(10), nullable=True)
    effect_duration = Column(String(50), nullable=True)

    # Section 4: Evidence
    evidence_quality = Column(String(50), nullable=True)
    disability_weight = Column(String(20), nullable=True)
    gbd_cause = Column(String(255), nullable=True)
    vsly_source = Column(String(100), nullable=True)
    life_table_source = Column(String(100), nullable=True)
    evidence_rows = Column(JSON, nullable=True)  # Array of {id, title, type, url}

    # Section 5: Timeline
    start_date = Column(String(20), nullable=True)
    end_date = Column(String(20), nullable=True)
    horizon = Column(String(10), nullable=True)
    discount_rate = Column(String(10), nullable=True)
    age_weighting = Column(String(20), nullable=True)

    # Section 6: Budget
    total_budget = Column(String(50), nullable=True)
    currency = Column(String(10), nullable=True)
    grant_amount = Column(String(50), nullable=True)
    budget_rows = Column(JSON, nullable=True)  # Array of {id, component, y1, y2, y3}

    # Section 7: Milestones
    milestone_rows = Column(JSON, nullable=True)  # Array of {id, desc, date, method}

    # Section 8: Model Parameters
    model_notes = Column(Text, nullable=True)
    oracle_data_sources = Column(Text, nullable=True)

    # Section 9: Indicators & MRV
    indicator_rows = Column(JSON, nullable=True)  # Array of {id, name, level, baseline, target}
    reporting_freq = Column(String(20), nullable=True)
    verifier = Column(String(255), nullable=True)

    # Metadata
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    simulations = relationship("SimulationResult", back_populates="project", cascade="all, delete-orphan")

    def __repr__(self) -> str:
        return f"<Project(id={self.id}, name={self.project_name}, country={self.country})>"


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

    # Provenance tracking - per-field source tracking
    field_provenance = Column(JSON, nullable=True)  # {field_name: "gbd_api"|"ai_estimated"|etc}
    field_confidence = Column(JSON, nullable=True)  # {field_name: "high"|"medium"|"low"}
    field_reasoning = Column(JSON, nullable=True)   # {field_name: "reasoning text"}
    field_sources = Column(JSON, nullable=True)     # {field_name: [{name, url, type}]}
    field_values = Column(JSON, nullable=True)      # {field_name: numeric_value} - actual estimated values

    # AI estimation metadata
    ai_estimation_metadata = Column(JSON, nullable=True)  # Model info, caveats, recommendations

    # Review workflow
    requires_review = Column(Boolean, default=False)
    review_flags = Column(JSON, nullable=True)      # List of field names requiring review
    user_overrides = Column(JSON, nullable=True)    # {field_name: {original, override, reason}}
    reviewed_by = Column(String(255), nullable=True)
    reviewed_at = Column(DateTime, nullable=True)

    # Metadata
    created_at = Column(DateTime, default=datetime.utcnow)
    simulation_type = Column(String(50), default="prospective")

    # Relationship
    project = relationship("Project", back_populates="simulations")

    def __repr__(self) -> str:
        return f"<SimulationResult(id={self.id}, project_id={self.project_id}, hly={self.total_hly_gained})>"
