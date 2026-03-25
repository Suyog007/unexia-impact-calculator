# Health4Life Impact Calculator - Development Plan

## Project Overview

Build an AI-Enabled Project Impact Calculator for the UN Health4Life Fund that:
1. Takes health project proposals as input
2. Fetches baseline epidemiological data automatically (live API)
3. Uses AI to find intervention effectiveness from research
4. Runs simulation to calculate Healthy Life Years (HLY) gained
5. Converts HLY to dollar value

**Scope:** Health/NCD projects only (tobacco, alcohol, salt, hypertension, etc.)

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| **Backend** | Python + FastAPI |
| **Database** | PostgreSQL |
| **ORM** | SQLAlchemy |
| **LLM** | Flexible (Claude / OpenAI / others via abstraction) |
| **Data Sources** | IHME GBD API, UN WPP API |
| **Frontend** | None for MVP (API-only) |
| **Hosting** | TBD (AWS / Railway / Render) |

---

## Project Structure

```
unexia-impact-calculator/
├── app/
│   ├── __init__.py
│   ├── main.py                 # FastAPI app entry point
│   ├── config.py               # Environment config
│   │
│   ├── api/
│   │   ├── __init__.py
│   │   ├── routes/
│   │   │   ├── projects.py     # Project CRUD endpoints
│   │   │   ├── simulation.py   # Run simulation endpoint
│   │   │   └── health.py       # Health check
│   │   └── dependencies.py     # Shared dependencies
│   │
│   ├── models/
│   │   ├── __init__.py
│   │   ├── project.py          # Project SQLAlchemy model
│   │   ├── milestone.py        # Milestone model
│   │   └── simulation_result.py
│   │
│   ├── schemas/
│   │   ├── __init__.py
│   │   ├── project.py          # Pydantic schemas
│   │   └── simulation.py
│   │
│   ├── services/
│   │   ├── __init__.py
│   │   ├── baseline_data.py    # GBD/UN API integration
│   │   ├── ai_evidence.py      # LLM evidence search
│   │   ├── parameter_builder.py # Build parameter cube
│   │   ├── simulation.py       # Simulation engine
│   │   └── impact_calculator.py
│   │
│   ├── llm/
│   │   ├── __init__.py
│   │   ├── base.py             # Abstract LLM interface
│   │   ├── claude.py           # Claude implementation
│   │   ├── openai.py           # OpenAI implementation
│   │   └── factory.py          # LLM factory
│   │
│   └── db/
│       ├── __init__.py
│       ├── database.py         # DB connection
│       └── migrations/
│
├── tests/
│   ├── test_api/
│   ├── test_services/
│   └── test_simulation/
│
├── data/
│   └── disability_weights.json  # Static reference data
│
├── requirements.txt
├── .env.example
├── docker-compose.yml
└── README.md
```

---

## Database Schema

### Projects Table
```sql
CREATE TABLE projects (
    id UUID PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    country VARCHAR(100) NOT NULL,
    disease VARCHAR(100) NOT NULL,
    intervention_type VARCHAR(100) NOT NULL,
    intervention_description TEXT,
    target_age_min INT NOT NULL,
    target_age_max INT NOT NULL,
    target_sex VARCHAR(20) DEFAULT 'both',
    population_size INT,
    budget DECIMAL(15,2),
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    status VARCHAR(50) DEFAULT 'draft',
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
```

### Milestones Table
```sql
CREATE TABLE milestones (
    id UUID PRIMARY KEY,
    project_id UUID REFERENCES projects(id),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    target_date DATE,
    verified_at TIMESTAMP,
    triggers_effect BOOLEAN DEFAULT true,
    effect_multiplier DECIMAL(5,4)  -- e.g., 0.90 for 10% reduction
);
```

### Simulation Results Table
```sql
CREATE TABLE simulation_results (
    id UUID PRIMARY KEY,
    project_id UUID REFERENCES projects(id),
    run_at TIMESTAMP DEFAULT NOW(),

    -- Inputs used
    baseline_data JSONB,
    intervention_effect DECIMAL(5,4),
    effect_source TEXT,
    effect_confidence VARCHAR(20),

    -- Outputs
    hly_gained DECIMAL(15,2),
    vsly_used DECIMAL(15,2),
    dollar_value DECIMAL(20,2),
    cost_per_hly DECIMAL(15,2),

    -- Full results
    yearly_breakdown JSONB
);
```

---

## API Endpoints

### Projects
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/projects` | Create new project |
| GET | `/api/projects` | List all projects |
| GET | `/api/projects/{id}` | Get project details |
| PUT | `/api/projects/{id}` | Update project |
| DELETE | `/api/projects/{id}` | Delete project |

### Milestones
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/projects/{id}/milestones` | Add milestone |
| PUT | `/api/milestones/{id}/verify` | Mark milestone as verified |

### Simulation
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/projects/{id}/simulate` | Run impact simulation |
| GET | `/api/projects/{id}/results` | Get simulation results |

### Data
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/data/countries` | List supported countries |
| GET | `/api/data/diseases` | List supported diseases |
| GET | `/api/data/interventions` | List WHO Best Buy interventions |

---

## Core Services

### 1. Baseline Data Service (`services/baseline_data.py`)

Fetches epidemiological parameters from external APIs:

```python
class BaselineDataService:
    async def get_parameters(
        self,
        country: str,
        disease: str,
        age_min: int,
        age_max: int
    ) -> BaselineParameters:
        """
        Returns:
        - incidence_rates: dict[age, float]
        - background_mortality: dict[age, float]
        - disease_mortality: dict[age, float]
        - disability_weight: float
        - population: dict[age, int]
        """
```

**Data Sources:**
- IHME GBD: https://ghdx.healthdata.org/gbd-2021
- UN WPP: https://population.un.org/wpp/

### 2. AI Evidence Service (`services/ai_evidence.py`)

Uses LLM to find intervention effectiveness:

```python
class AIEvidenceService:
    async def find_effect_size(
        self,
        intervention_type: str,
        intervention_description: str,
        disease: str,
        country: str
    ) -> EffectEstimate:
        """
        Returns:
        - incidence_multiplier: float (e.g., 0.90 = 10% reduction)
        - mortality_multiplier: float (optional)
        - confidence: str (high/medium/low)
        - sources: list[str]
        - reasoning: str
        """
```

### 3. Simulation Engine (`services/simulation.py`)

Runs the multi-state life table simulation:

```python
class SimulationEngine:
    def run(
        self,
        baseline_params: BaselineParameters,
        intervention_effect: EffectEstimate,
        years: int,
        population: int
    ) -> SimulationResult:
        """
        Compares two scenarios:
        - Baseline: no intervention
        - Intervention: with effect applied

        Returns:
        - hly_baseline: float
        - hly_intervention: float
        - hly_gained: float
        - yearly_breakdown: list[YearResult]
        """
```

### 4. Impact Calculator (`services/impact_calculator.py`)

Converts HLY to dollar value:

```python
class ImpactCalculator:
    def calculate(
        self,
        hly_gained: float,
        project_budget: float,
        country: str
    ) -> ImpactResult:
        """
        Returns:
        - hly_gained: float
        - vsly: float (country-adjusted)
        - dollar_value: float
        - cost_per_hly: float
        - cost_effectiveness_rating: str
        """
```

---

## LLM Abstraction Layer

```python
# llm/base.py
from abc import ABC, abstractmethod

class BaseLLM(ABC):
    @abstractmethod
    async def complete(self, prompt: str, system: str = None) -> str:
        pass

# llm/claude.py
class ClaudeLLM(BaseLLM):
    async def complete(self, prompt: str, system: str = None) -> str:
        # Use Anthropic SDK
        pass

# llm/openai.py
class OpenAILLM(BaseLLM):
    async def complete(self, prompt: str, system: str = None) -> str:
        # Use OpenAI SDK
        pass

# llm/factory.py
def get_llm(provider: str = None) -> BaseLLM:
    provider = provider or settings.LLM_PROVIDER
    if provider == "claude":
        return ClaudeLLM()
    elif provider == "openai":
        return OpenAILLM()
    else:
        raise ValueError(f"Unknown LLM provider: {provider}")
```

---

## MVP Development Tasks

### Phase 1: Project Foundation
- [ ] Initialize FastAPI project structure
- [ ] Set up PostgreSQL database
- [ ] Create SQLAlchemy models (Project, Milestone, SimulationResult)
- [ ] Implement Pydantic schemas
- [ ] Build project CRUD endpoints
- [ ] Add milestone endpoints
- [ ] Write basic tests

### Phase 2: Data Integration
- [ ] Research GBD API access (may need registration)
- [ ] Research UN WPP API access
- [ ] Implement BaselineDataService
- [ ] Add caching layer (Redis or in-memory)
- [ ] Create fallback with static data if API fails
- [ ] Add `/api/data/*` endpoints

### Phase 3: AI Evidence
- [ ] Create LLM abstraction layer
- [ ] Implement Claude provider
- [ ] Implement OpenAI provider
- [ ] Build evidence search prompts
- [ ] Implement AIEvidenceService
- [ ] Add confidence scoring logic

### Phase 4: Simulation Engine
- [ ] Implement basic life table model
- [ ] Build state transition logic (Healthy → Diseased → Dead)
- [ ] Add intervention effect application
- [ ] Calculate HLY difference
- [ ] Implement VSLY valuation
- [ ] Build simulation endpoint

### Phase 5: Integration & Testing
- [ ] End-to-end flow testing
- [ ] Add example project (Georgia Tobacco Tax)
- [ ] API documentation (OpenAPI/Swagger)
- [ ] Docker setup
- [ ] Deployment configuration

---

## Verification Plan

### Unit Tests
- Test each service independently
- Mock external APIs (GBD, UN, LLM)

### Integration Tests
- Test full simulation flow with known inputs
- Verify outputs match expected ranges from client examples

### Manual Testing
Run full flow with Georgia Tobacco Tax example:
```
Input:
  - Country: Georgia
  - Disease: Tobacco-related (lung cancer, COPD, CVD)
  - Age: 25-64
  - Intervention: Tobacco tax increase to 75%
  - Budget: $1.5M

Expected Output (approximate):
  - HLY gained: 12,000 - 18,000
  - Dollar value: $1.0 - 1.5 Billion
  - Cost per HLY: $83 - $125
```

---

## Files to Create (In Order)

1. `requirements.txt` - Dependencies
2. `app/config.py` - Settings
3. `app/db/database.py` - DB connection
4. `app/models/` - SQLAlchemy models
5. `app/schemas/` - Pydantic schemas
6. `app/api/routes/projects.py` - Project endpoints
7. `app/services/baseline_data.py` - Data fetching
8. `app/llm/` - LLM abstraction
9. `app/services/ai_evidence.py` - Evidence search
10. `app/services/simulation.py` - Simulation engine
11. `app/services/impact_calculator.py` - HLY to dollars
12. `app/api/routes/simulation.py` - Simulation endpoint
13. `app/main.py` - App entry point

---

## Environment Variables

```env
# Database
DATABASE_URL=postgresql://user:pass@localhost:5432/impact_calculator

# LLM
LLM_PROVIDER=claude  # or openai
ANTHROPIC_API_KEY=sk-ant-...
OPENAI_API_KEY=sk-...

# External APIs
GBD_API_KEY=...  # if required
UN_API_KEY=...   # if required

# App
DEBUG=true
VSLY_DEFAULT=85000  # USD, adjustable per country
```
