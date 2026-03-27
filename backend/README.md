# Health4Life Impact Calculator - MVP

API for calculating **Prospective Impact** (Healthy Life Years gained + dollar value) for health intervention projects.

## Overview

This API calculates the expected health impact of interventions by:
1. Fetching baseline health data (prevalence, disability weights) from external APIs or fallback data
2. Optionally using AI to search for intervention effectiveness evidence
3. Running a simplified HLY (Healthy Life Years) calculation
4. Returning results with full parameter transparency

## Tech Stack

- **Framework**: FastAPI
- **Database**: PostgreSQL (async with asyncpg)
- **LLM**: Claude (Anthropic API)
- **External Data**: IHME GBD, UN WPP (with JSON fallback)

## Quick Start

### 1. Prerequisites

- Python 3.11+
- PostgreSQL 14+
- Anthropic API key (for AI evidence search)

### 2. Installation

```bash
# Clone and navigate to the project
cd unexia-impact-calculator

# Create virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Copy environment template
cp .env.example .env
# Edit .env with your configuration
```

### 3. Database Setup

```bash
# Create PostgreSQL database
createdb impact_calculator

# Update DATABASE_URL in .env
# DATABASE_URL=postgresql+asyncpg://user:password@localhost:5432/impact_calculator
```

### 4. Run the Server

```bash
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

### 5. Access the API

- **Swagger UI**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc
- **Health Check**: http://localhost:8000/api/v1/health

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/health` | Health check |
| POST | `/api/v1/projects` | Create a project |
| GET | `/api/v1/projects` | List all projects |
| GET | `/api/v1/projects/{id}` | Get a specific project |
| PATCH | `/api/v1/projects/{id}` | Update a project |
| DELETE | `/api/v1/projects/{id}` | Delete a project |
| POST | `/api/v1/simulation/{project_id}/simulate` | Run impact simulation |
| GET | `/api/v1/simulation/reference/countries` | Get supported countries |
| GET | `/api/v1/simulation/reference/interventions` | Get intervention types |

## Example: Create and Simulate a Project

### 1. Create a Project

```bash
curl -X POST "http://localhost:8000/api/v1/projects" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Georgia Tobacco Tax",
    "country": "georgia",
    "target_population_description": "Adult smokers 25-64",
    "target_population_size": 450000,
    "age_min": 25,
    "age_max": 64,
    "disease_focus": "tobacco",
    "intervention_type": "tobacco_tax",
    "intervention_description": "Raise tobacco excise tax to 75% of retail price",
    "budget_usd": 1500000,
    "start_year": 2026,
    "end_year": 2030,
    "coverage_rate": 0.85,
    "implementation_factor": 0.90
  }'
```

### 2. Run Simulation

```bash
curl -X POST "http://localhost:8000/api/v1/simulation/{project_id}/simulate" \
  -H "Content-Type: application/json" \
  -d '{
    "use_ai_evidence": false,
    "efficacy_override": 0.10
  }'
```

### Expected Results

For Georgia Tobacco Tax:
- **HLY Gained**: ~12,000 - 18,000
- **Cost per HLY**: $83 - $125
- **Verdict**: Highly Cost-Effective

## HLY Calculation Formula

```
1. Population-level effect:
   adjusted_effect = efficacy × coverage_rate × implementation_factor

2. Cases prevented per year:
   cases_prevented = target_population × baseline_prevalence × adjusted_effect

3. HLY per case prevented:
   utility_gain = 1 - disability_weight
   hly_per_case = average_years_with_disease × utility_gain

4. Total HLY (with ramp-up):
   total_hly = Σ(cases_prevented × ramp_up_factor[year] × hly_per_case)

5. Dollar value:
   dollar_value = total_hly × VSLY
   cost_per_hly = budget / total_hly
```

## Supported Countries (Fallback Data)

- **Georgia**: Tobacco interventions
- **Kenya**: Salt reduction, hypertension
- **India**: Tobacco, cardiovascular

Other countries will attempt to fetch data from GBD/UN APIs.

## Running Tests

```bash
# Run all tests
pytest

# Run with coverage
pytest --cov=app --cov-report=term-missing

# Run specific test file
pytest tests/test_simulation.py -v
```

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `DATABASE_URL` | PostgreSQL connection string | Required |
| `ANTHROPIC_API_KEY` | Claude API key | Optional |
| `GBD_API_BASE_URL` | IHME GBD API URL | https://gbd-api.healthdata.org |
| `UN_WPP_API_BASE_URL` | UN WPP API URL | https://population.un.org/dataportalapi |
| `DEBUG` | Enable debug mode | true |
| `VSLY_DEFAULT` | Default VSLY value | 85000 |
| `USE_FALLBACK_ONLY` | Skip external APIs | false |

## Project Structure

```
unexia-impact-calculator/
├── app/
│   ├── main.py                 # FastAPI entry point
│   ├── config.py               # Settings
│   ├── api/routes/
│   │   ├── health.py           # Health check
│   │   ├── projects.py         # Project CRUD
│   │   └── simulation.py       # Simulation endpoints
│   ├── connectors/             # External data connectors
│   │   ├── base.py             # Abstract interface
│   │   ├── gbd.py              # GBD API
│   │   ├── un_wpp.py           # UN WPP API
│   │   ├── static.py           # JSON fallback
│   │   └── composite.py        # Orchestrator
│   ├── services/
│   │   ├── data_service.py     # Data orchestration
│   │   ├── impact_calculator.py # HLY calculation
│   │   └── ai_evidence.py      # AI evidence search
│   ├── llm/                    # LLM integration
│   │   ├── base.py
│   │   ├── claude.py
│   │   └── factory.py
│   ├── schemas/                # Pydantic models
│   │   ├── project.py
│   │   └── simulation.py
│   └── db/                     # Database
│       ├── database.py
│       └── models.py
├── data/
│   └── fallback_data.json      # Verified Georgia/Kenya data
├── tests/
│   ├── test_connectors.py
│   └── test_simulation.py
├── requirements.txt
├── .env.example
└── README.md
```

## Data Flow

```
Project Request
      │
      ▼
CompositeDataConnector
      │
      ├── GBD API (prevalence, disability weights)
      │
      ├── UN WPP API (population, life expectancy)
      │
      └── JSON Fallback (verified Georgia/Kenya data)
      │
      ▼
ImpactCalculator
      │
      ▼
SimulationResponse (HLY, dollar value, cost per HLY)
```

## License

Proprietary - Health4Life Fund
