# Health4Life Impact Calculator - MVP Development Plan

## Overview

Build an API-only MVP that calculates **Prospective Impact** (HLY gained + dollar value) for health projects, with automatic data fetching from external APIs.

**Tech Stack:** Python + FastAPI + PostgreSQL + Claude LLM + External APIs (GBD, UN)

---

## MVP Scope

### In Scope
- Simplified HLY calculation (no full life table)
- **External API connectors** (GBD, UN WPP) with JSON fallback
- Works for ANY country automatically (no manual data entry)
- AI evidence search (Claude only)
- JSON API with Swagger docs
- PostgreSQL for project storage

### Out of Scope (Deferred)
- Full multi-state life table simulation
- Validated Impact (milestone-based)
- Frontend UI
- Multiple LLM providers
- Authentication

---

## Project Structure

```
unexia-impact-calculator/
├── app/
│   ├── __init__.py
│   ├── main.py                      # FastAPI entry point
│   ├── config.py                    # Settings
│   ├── api/routes/
│   │   ├── health.py                # Health check
│   │   ├── projects.py              # Project CRUD
│   │   └── simulation.py            # Main simulation endpoint
│   ├── schemas/
│   │   ├── project.py               # Input/output models
│   │   └── simulation.py            # Simulation request/response
│   ├── connectors/                  # NEW: External data connectors
│   │   ├── __init__.py
│   │   ├── base.py                  # Abstract connector interface
│   │   ├── gbd.py                   # IHME GBD API connector
│   │   ├── un_wpp.py                # UN World Population API connector
│   │   ├── static.py                # JSON fallback connector
│   │   └── composite.py             # Combines all connectors with fallback
│   ├── services/
│   │   ├── data_service.py          # Orchestrates data fetching
│   │   ├── ai_evidence.py           # LLM evidence search
│   │   └── impact_calculator.py     # Simplified HLY calculation
│   ├── llm/
│   │   ├── base.py                  # Abstract LLM interface
│   │   ├── claude.py                # Claude implementation
│   │   └── factory.py               # LLM factory
│   └── db/
│       ├── database.py              # DB connection
│       └── models.py                # SQLAlchemy models
├── data/
│   └── fallback_data.json           # Fallback data (Georgia/Kenya verified)
├── tests/
│   ├── test_simulation.py           # Verification tests
│   ├── test_connectors.py           # Connector tests
│   └── test_evidence.py             # LLM tests
├── requirements.txt
├── .env.example
└── README.md
```

---

## Data Connector Architecture

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                         DATA FLOW (Option C: Hybrid)                         │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│   Project Request                                                           │
│   (country="india", disease="tobacco")                                      │
│         │                                                                   │
│         ▼                                                                   │
│   ┌─────────────────────────────────────────────────────────────────────┐  │
│   │                     CompositeDataConnector                          │  │
│   │   (Orchestrates all data sources with fallback logic)               │  │
│   └─────────────────────────────────────────────────────────────────────┘  │
│         │                                                                   │
│         ├──────────────────┬──────────────────┬─────────────────────────   │
│         ▼                  ▼                  ▼                             │
│   ┌──────────┐       ┌──────────┐       ┌──────────┐                       │
│   │ GBD API  │       │ UN WPP   │       │ JSON     │                       │
│   │Connector │       │Connector │       │ Fallback │                       │
│   └──────────┘       └──────────┘       └──────────┘                       │
│         │                  │                  │                             │
│         ▼                  ▼                  ▼                             │
│   Prevalence,        Population,         Verified data                     │
│   Disability         Life tables,        for Georgia &                     │
│   weights            VSLY                Kenya                             │
│                                                                             │
│   LOGIC: Try GBD → Try UN → Fall back to JSON → Error if not found        │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Connector Interface

```python
class BaseDataConnector(ABC):
    @abstractmethod
    async def get_prevalence(self, country: str, disease: str) -> float: ...

    @abstractmethod
    async def get_disability_weight(self, disease: str) -> float: ...

    @abstractmethod
    async def get_population(self, country: str, age_min: int, age_max: int) -> int: ...

    @abstractmethod
    async def get_vsly(self, country: str) -> float: ...
```

### Fallback Logic

```python
# app/connectors/composite.py
class CompositeDataConnector:
    async def get_baseline_data(self, country, disease):
        # 1. Try GBD API first (most authoritative)
        try:
            return await self.gbd_connector.get_data(country, disease)
        except (APIError, NotFound):
            pass

        # 2. Try UN WPP for population data
        try:
            return await self.un_connector.get_data(country, disease)
        except (APIError, NotFound):
            pass

        # 3. Fall back to local JSON (verified examples)
        try:
            return await self.static_connector.get_data(country, disease)
        except NotFound:
            raise DataNotFoundError(f"No data for {country}/{disease}")
```

---

## Implementation Phases

### Phase 1: Foundation (Files 1-6)
1. `requirements.txt` - Dependencies (including httpx for API calls)
2. `.env.example` - Environment template (with API endpoints)
3. `app/config.py` - Settings from environment
4. `app/db/database.py` - PostgreSQL connection
5. `app/db/models.py` - Project, SimulationResult models
6. `app/main.py` - FastAPI app with health check

### Phase 2: Data Connectors (Files 7-13) ← NEW
7. `app/connectors/base.py` - Abstract connector interface
8. `app/connectors/gbd.py` - GBD API connector
9. `app/connectors/un_wpp.py` - UN WPP API connector
10. `app/connectors/static.py` - JSON fallback connector
11. `app/connectors/composite.py` - Orchestrator with fallback logic
12. `data/fallback_data.json` - Verified Georgia + Kenya data
13. `app/services/data_service.py` - High-level data service

### Phase 3: Schemas + Core Calculation (Files 14-17)
14. `app/schemas/project.py` - Project input/output
15. `app/schemas/simulation.py` - Simulation request/response
16. `app/services/impact_calculator.py` - Simplified HLY formula
17. `app/api/routes/simulation.py` - Simulation endpoint

### Phase 4: LLM Integration (Files 18-21)
18. `app/llm/base.py` - Abstract interface
19. `app/llm/claude.py` - Claude implementation
20. `app/llm/factory.py` - LLM factory
21. `app/services/ai_evidence.py` - Evidence search service

### Phase 5: API + Testing (Files 22-25)
22. `app/api/routes/projects.py` - Project CRUD
23. `tests/test_connectors.py` - Connector tests (mock APIs)
24. `tests/test_simulation.py` - Verification tests
25. `README.md` - Setup instructions

---

## Simplified HLY Formula

```python
# Population-level effect
adjusted_effect = efficacy * coverage_rate * implementation_factor

# Cases prevented per year
cases_prevented = target_population * baseline_prevalence * adjusted_effect

# HLY per case prevented
utility_gain = 1 - disability_weight
hly_per_case = average_years_with_disease * utility_gain

# Total HLY (with ramp-up over horizon)
total_hly = sum(cases_prevented * ramp_up_factor[year] * hly_per_case
               for year in range(horizon_years))

# Dollar value
dollar_value = total_hly * vsly
cost_per_hly = budget / total_hly
```

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/health` | Health check |
| POST | `/api/v1/projects` | Create project |
| GET | `/api/v1/projects` | List projects |
| GET | `/api/v1/projects/{id}` | Get project |
| POST | `/api/v1/projects/{id}/simulate` | Run simulation |
| GET | `/api/v1/reference/countries` | Supported countries |
| GET | `/api/v1/reference/interventions` | Intervention types |

---

## External API Sources

| Data | Primary Source | Endpoint |
|------|---------------|----------|
| Prevalence | IHME GBD | `https://gbd-api.healthdata.org/` |
| Disability Weights | IHME GBD | `https://gbd-api.healthdata.org/` |
| Population | UN WPP | `https://population.un.org/dataportalapi/` |
| Life Tables | UN WPP | `https://population.un.org/dataportalapi/` |
| VSLY | World Bank | Derived from GDP per capita |

## Fallback Data (Georgia + Kenya - Verified)

```json
{
  "georgia": {
    "tobacco": {
      "baseline_prevalence": 0.273,
      "disability_weight": 0.32,
      "average_years_with_disease": 15,
      "vsly_usd": 85000,
      "default_efficacy": 0.10,
      "data_source": "manual_gbd_2021"
    }
  },
  "kenya": {
    "salt": {
      "baseline_prevalence": 0.30,
      "disability_weight": 0.26,
      "average_years_with_disease": 12,
      "vsly_usd": 42000,
      "default_efficacy": 0.08,
      "data_source": "manual_gbd_2021"
    }
  }
}
```

**Note:** Fallback data is only used when external APIs fail or return no data.

---

## Verification Criteria

### Georgia Tobacco Tax
- **Input:** 450K target, 85% coverage, 0.90 impl factor, $1.5M budget
- **Expected HLY:** 12,000 - 18,000
- **Expected $/HLY:** $83 - $125

### Kenya Salt Reduction
- **Input:** 3.6M target, 60% coverage, 0.70 impl factor, $2.1M budget
- **Expected HLY:** 25,000 - 40,000
- **Expected $/HLY:** $52 - $84

---

## Dependencies

```
fastapi==0.109.0
uvicorn==0.27.0
sqlalchemy==2.0.25
asyncpg==0.29.0
pydantic==2.5.3
pydantic-settings==2.1.0
anthropic==0.18.0
python-dotenv==1.0.0
httpx==0.26.0              # For external API calls
aiohttp==3.9.0             # Alternative async HTTP client
tenacity==8.2.0            # Retry logic for API calls
pytest==8.0.0
pytest-asyncio==0.23.4
respx==0.20.0              # Mock httpx for testing
```

---

## Environment Variables

```
# Database
DATABASE_URL=postgresql+asyncpg://user:pass@localhost:5432/impact_calculator

# LLM
ANTHROPIC_API_KEY=sk-ant-...

# External APIs
GBD_API_BASE_URL=https://gbd-api.healthdata.org
UN_WPP_API_BASE_URL=https://population.un.org/dataportalapi
GBD_API_KEY=               # If required (check GBD docs)
UN_API_KEY=                # If required (check UN docs)

# App Settings
DEBUG=true
VSLY_DEFAULT=85000
API_TIMEOUT_SECONDS=30
USE_FALLBACK_ONLY=false    # Set true to skip external APIs (testing)
```

---

## Critical Reference Files

1. `/Users/suyogadhikari/Documents/work/unexia agent/Impact Calculator - Process Flow & Examples.md` - Full specification with formulas and examples
2. `/Users/suyogadhikari/Documents/work/unexia agent/docs/DEVELOPMENT_PLAN.md` - Existing architecture reference
3. `/Users/suyogadhikari/Documents/work/unexia agent/Impact-report-template-main/impact_model_intake_form_general.html` - Input field reference

---

## Verification Plan

1. **Connector tests:** Test each connector independently (mock external APIs)
2. **Fallback tests:** Verify fallback logic when APIs fail
3. **Unit tests:** Test impact calculator formula
4. **Integration tests:** Test full simulation flow for Georgia & Kenya
5. **New country test:** Test with a country NOT in fallback (e.g., India) - should fetch from API
6. **Manual testing:** Verify Swagger UI, test with example payloads
7. **Acceptance criteria:**
   - Georgia & Kenya produce HLY within expected ranges
   - New countries work automatically via API
   - Graceful fallback when APIs unavailable

## How It Works for ANY Country

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  EXAMPLE: Client submits project for "India"                                │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  1. Request: POST /api/v1/projects/simulate                                │
│     Body: { "country": "india", "disease": "tobacco", ... }                │
│                                                                             │
│  2. System calls CompositeDataConnector.get_baseline_data("india","tobacco")│
│                                                                             │
│  3. CompositeDataConnector tries:                                          │
│     a) GBD API → GET /prevalence?country=india&cause=tobacco               │
│        ✅ Returns prevalence=0.28, disability_weight=0.30                  │
│                                                                             │
│     b) UN WPP API → GET /population?country=india&age=25-64                │
│        ✅ Returns population=450,000,000                                   │
│                                                                             │
│  4. Impact Calculator runs with fetched data                               │
│                                                                             │
│  5. Result returned - NO manual intervention needed!                       │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```
