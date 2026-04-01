# Life Table Engine Implementation Plan

## Overview

Upgrade the impact calculator from simplified HLY formula to a full multi-state life table engine that tracks population cohorts year-by-year.

---

## Phase 1: Database & Schema Updates

### 1.1 Add new fields to Prisma schema

**File:** `prisma/schema.prisma`

Add to `Project` model:
```prisma
// Section 4b: Life Table Inputs
incidenceRate       String? @map("incidence_rate")
remissionRate       String? @map("remission_rate")
mortalityRelativeRisk String? @map("mortality_relative_risk")
remissionApplicable String? @map("remission_applicable")  // yes/no/partial
ageSpecificRates    String? @map("age_specific_rates")    // yes/no
rateChangeOverTime  String? @map("rate_change_over_time") // yes/no
```

Add to `SimulationResult` model:
```prisma
// Life table results
hlyByDecade         Json?   @map("hly_by_decade")         // {2030: x, 2040: y, ...}
hlyDiscounted       Float?  @map("hly_discounted")        // 3% discount rate
cohortBreakdown     Json?   @map("cohort_breakdown")      // by age group
nearTermHly         Float?  @map("near_term_hly")         // 10-year impact
```

### 1.2 Run migration
```bash
npx prisma db push
npx prisma generate
```

---

## Phase 2: Life Table Data Integration

### 2.1 Create life table data structure

**File:** `src/lib/data/life-tables/index.ts`

```typescript
interface LifeTableEntry {
  age: number;
  mortality_rate: number;  // μH - probability of death
  survival_rate: number;   // 1 - mortality_rate
}

interface CountryLifeTable {
  country: string;
  year: number;
  source: string;
  male: LifeTableEntry[];
  female: LifeTableEntry[];
  combined: LifeTableEntry[];
}
```

### 2.2 Add UN WPP data

**File:** `src/lib/data/life-tables/un-wpp-2024.json`

Download from UN World Population Prospects:
- Mortality rates by single age (0-99)
- By country
- By sex (male, female, combined)

### 2.3 Create life table service

**File:** `src/lib/services/life-table-data.ts`

```typescript
export function getLifeTable(country: string, year?: number): CountryLifeTable
export function getMortalityRate(country: string, age: number, sex?: string): number
export function getAgeDistribution(country: string): number[]
```

---

## Phase 3: New Form Section (Section 4b)

### 3.1 Update types

**File:** `src/lib/types.ts`

Add to `ProjectData` interface:
```typescript
// Section 4b: Life Table Inputs
incidenceRate: string;
remissionRate: string;
mortalityRelativeRisk: string;
remissionApplicable: string;
ageSpecificRates: string;
rateChangeOverTime: string;
```

### 3.2 Update validation schema

**File:** `src/lib/validation/project-schema.ts`

Add validation for new fields with appropriate bounds.

### 3.3 Create form section component

**File:** `src/components/project-form/sections/section-life-table.tsx`

Fields:
- Incidence hazard (i) - numeric input + source dropdown
- Remission hazard (r) - numeric input + source dropdown
- Excess mortality relative risk - numeric input + source dropdown
- Is remission applicable? - select (Yes/No/Partial)
- Do rates vary by age/sex? - select (Yes/No)
- Info box explaining these are auto-populated but can be overridden

### 3.4 Add section to form navigation

**File:** `src/components/project-form/project-form.tsx`

Add Section 4b between Evidence (4) and Timeline (5).

---

## Phase 4: Life Table Calculation Engine

### 4.1 Create cohort model

**File:** `src/lib/services/life-table-engine.ts`

```typescript
interface Cohort {
  age: number;
  healthy: number;
  diseased: number;
}

interface SimulationState {
  year: number;
  cohorts: Cohort[];
  totalHealthy: number;
  totalDiseased: number;
  totalDead: number;
  hlyThisYear: number;
  cumulativeHly: number;
}

interface LifeTableParams {
  incidenceRate: number;      // i
  remissionRate: number;      // r
  mortalityRelativeRisk: number;  // RR
  disabilityWeight: number;
  country: string;
}
```

### 4.2 Implement core simulation functions

```typescript
// Initialize cohorts from population and prevalence
function initializeCohorts(
  population: number,
  prevalence: number,
  ageDistribution: number[]
): Cohort[]

// Apply one year of transitions
function stepYear(
  cohorts: Cohort[],
  params: LifeTableParams,
  lifeTable: CountryLifeTable
): Cohort[]

// Run full simulation
function runSimulation(
  initialCohorts: Cohort[],
  params: LifeTableParams,
  horizonYears: number,
  interventionParams?: Partial<LifeTableParams>
): SimulationState[]

// Calculate HLY difference between scenarios
function calculateImpact(
  baselineResults: SimulationState[],
  interventionResults: SimulationState[],
  discountRate?: number
): ImpactResult
```

### 4.3 Transition logic (per year, per cohort)

```typescript
function applyTransitions(cohort: Cohort, params: LifeTableParams, μH: number): Cohort {
  const { incidenceRate: i, remissionRate: r, mortalityRelativeRisk: RR } = params;
  const μX = μH * RR;  // Excess mortality for diseased

  // Healthy → Diseased (incidence)
  const newDiseased = cohort.healthy * i;

  // Diseased → Healthy (remission)
  const recovered = cohort.diseased * r;

  // Healthy → Dead
  const healthyDeaths = cohort.healthy * μH;

  // Diseased → Dead (higher mortality)
  const diseasedDeaths = cohort.diseased * μX;

  return {
    age: cohort.age + 1,
    healthy: cohort.healthy - newDiseased + recovered - healthyDeaths,
    diseased: cohort.diseased + newDiseased - recovered - diseasedDeaths,
  };
}
```

### 4.4 Add births and aging

```typescript
function ageCohortsAndAddBirths(
  cohorts: Cohort[],
  birthRate: number
): Cohort[] {
  // Shift all cohorts up by 1 year
  const aged = cohorts.slice(0, -1).map(c => ({ ...c, age: c.age + 1 }));

  // Add new birth cohort at age 0
  const newborns: Cohort = { age: 0, healthy: birthRate, diseased: 0 };

  return [newborns, ...aged];
}
```

---

## Phase 5: API Integration

### 5.1 Update simulation endpoint

**File:** `src/app/api/simulation/[projectId]/simulate/route.ts`

- Use new life table engine instead of simplified calculator
- Pass life table parameters from project
- Return enhanced results (by decade, discounted, etc.)

### 5.2 Add life table data endpoint

**File:** `src/app/api/life-tables/[country]/route.ts`

```typescript
GET /api/life-tables/Kenya
// Returns mortality rates by age for Kenya
```

---

## Phase 6: Enhanced Report Output

### 6.1 Update simulation response schema

**File:** `src/app/api/simulation/[projectId]/simulate/route.ts`

Return additional fields:
```typescript
{
  // Existing
  totalHlyGained: number,
  dollarValue: number,
  costPerHly: number,

  // New
  nearTermHly: number,        // 10-year impact
  hlyDiscounted: number,      // 3% discount rate
  hlyByDecade: {
    "2030": number,
    "2040": number,
    "2050": number,
    // ...
  },
  cohortBreakdown: {
    "0-19": number,
    "20-39": number,
    "40-59": number,
    "60-79": number,
    "80+": number,
  }
}
```

### 6.2 Update report components

**File:** `src/components/report/sections/impact-results-section.tsx`

Add:
- Near-term vs long-term comparison
- Decade-by-decade chart
- Discounted vs undiscounted values
- Age cohort breakdown

---

## Phase 7: Testing & Validation

### 7.1 Unit tests for life table engine

- Test transition calculations
- Test cohort aging
- Test HLY calculation
- Compare with known results from Jeremy's examples

### 7.2 Integration tests

- Test full simulation API
- Test with Georgia tobacco example (should get ~12,000-18,000 HLY)
- Test with Kenya salt example (should get ~25,000-40,000 HLY)

### 7.3 Validation with client

- Run simulations for all 4 examples in Jeremy's document
- Compare results with expected ranges
- Get sign-off before production deployment

---

## Implementation Order

| Phase | Description | Estimate |
|-------|-------------|----------|
| 1 | Database schema updates | Day 1 |
| 2 | Life table data integration | Day 1-2 |
| 3 | Form Section 4b | Day 2-3 |
| 4 | Life table calculation engine | Day 3-5 |
| 5 | API integration | Day 5-6 |
| 6 | Enhanced report output | Day 6-7 |
| 7 | Testing & validation | Day 7-8 |

**Total: ~8 working days**

---

## Files to Create

| File | Purpose |
|------|---------|
| `src/lib/data/life-tables/index.ts` | Life table types and exports |
| `src/lib/data/life-tables/un-wpp-2024.json` | UN mortality data |
| `src/lib/services/life-table-data.ts` | Life table data access |
| `src/lib/services/life-table-engine.ts` | Core simulation engine |
| `src/components/project-form/sections/section-life-table.tsx` | Form section 4b |
| `src/app/api/life-tables/[country]/route.ts` | Life table API |

## Files to Modify

| File | Changes |
|------|---------|
| `prisma/schema.prisma` | Add new fields |
| `src/lib/types.ts` | Add Section 4b types |
| `src/lib/validation/project-schema.ts` | Add validation |
| `src/lib/constants.ts` | Add new dropdowns |
| `src/components/project-form/project-form.tsx` | Add Section 4b |
| `src/app/api/simulation/[projectId]/simulate/route.ts` | Use new engine |
| `src/components/report/sections/impact-results-section.tsx` | Enhanced output |
| `CLAUDE.md` | Document new architecture |

---

## Risk Mitigation

1. **UN Data Format** - Download and validate data format before building
2. **Performance** - 100 cohorts × 100 years = 10,000 iterations; should be fast but monitor
3. **Backwards Compatibility** - Keep simplified calculator as fallback option
4. **Data Accuracy** - Validate against Jeremy's worked examples before release
