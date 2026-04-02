# Life Table Engine Implementation Plan

## Overview

Upgrade the impact calculator from simplified HLY formula to a full multi-state life table engine that tracks population cohorts year-by-year using matrix exponential propagation.

**Mathematical Foundation:** Based on the standard epidemiological multi-state life table model where state transitions are governed by a generator matrix A, solved via matrix exponential: `y(1) = e^A · y(0)`.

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
  mortality_rate: number;  // μH - probability of death (will be converted to hazard)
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
export function getBirthRate(country: string): number
```

---

## Phase 3: New Form Section (Section 4b)

### 3.1 Update types

**File:** `src/lib/types.ts`

Add to `ProjectData` interface:
```typescript
// Section 4b: Life Table Inputs & Health State Transitions
incidenceRate: string;           // Source prevalence/incidence (converted to hazard)
remissionRate: string;           // Recovery rate (0 for many NCDs)
mortalityRelativeRisk: string;   // Excess mortality for diseased state
remissionApplicable: string;     // yes/no/partial
ageSpecificRates: string;        // Do rates vary by age/sex?
rateChangeOverTime: string;      // Do rates change over project period?
```

### 3.2 Update validation schema

**File:** `src/lib/validation/project-schema.ts`

Add validation for new fields with appropriate bounds:
- `incidenceRate`: 0-1 (probability) or >0 (hazard)
- `remissionRate`: 0-1
- `mortalityRelativeRisk`: ≥1 (1 = no excess mortality)

### 3.3 Create form section component

**File:** `src/components/project-form/sections/section-life-table.tsx`

**Health State Structure Display:**
| State | Description | Utility Weight |
|-------|-------------|----------------|
| Healthy | No disease or risk condition | 1.0 (full health) |
| Diseased (X) | Living with the condition | 1 − d (from disability weight) |
| Dead | Absorbing state | 0 |

**Fields:**
- Incidence hazard (i) - numeric input + source dropdown + info: "System converts probability to hazard automatically"
- Remission hazard (r) - numeric input + source dropdown
- Excess mortality relative risk (RR) - numeric input + source dropdown
- Is remission applicable? - select (Yes/No/Partial)
- Do rates vary by age/sex? - select (Yes - specify / No)
- Do rates change over project period? - select (Yes - specify / No)
- Info box explaining these are auto-populated from GBD/WHO but can be overridden

### 3.4 Add section to form navigation

**File:** `src/components/project-form/project-form.tsx`

Add Section 4b between Evidence (4) and Timeline (5).

---

## Phase 4: Life Table Calculation Engine

### 4.1 Core Types (Parameter Cube)

**File:** `src/lib/services/life-table-engine/types.ts`

```typescript
// State indexing
enum LivingState {
  Healthy = 0,
  X = 1,
  // Future: X2 = 2, X12 = 3, ...
}

// Parameter cube key
interface CubeKey {
  year: number;
  age: number;
  state?: string;           // For utility weights
  parameterType: string;    // incidence, remission, mortality, utility
  sex?: string;             // Optional
}

// Cell parameters for one-disease model
interface CellParametersOneDisease {
  incidenceHX: number;      // Hazard: Healthy → Diseased
  remissionXH: number;      // Hazard: Diseased → Healthy
  mortalityH: number;       // Hazard: Healthy → Dead
  mortalityX: number;       // Hazard: Diseased → Dead (= mortalityH * RR)
  utilityH: number;         // Usually 1.0
  utilityX: number;         // 1 - disabilityWeight
}

// Population state as vector
interface PopulationState {
  living: number[];         // [H, X] for one-disease model
}

// Cell result with person-time
interface CellResult {
  year: number;
  age: number;
  startState: number[];
  endState: number[];
  statePersonTime: number[];          // Integrated via quadrature
  utilityAdjustedPersonTime: number;  // L* = sum(utility[j] * personTime[j])
  deathsDuringInterval: number;       // Mass balance: start - end
}

// Scenario result
interface ScenarioResult {
  scenarioId: string;
  totalHLY: number;
  cells: CellResult[];
}

// Parameter cube (JSON schema compliant)
interface ParameterCube {
  scenarioId: string;
  horizonYears: number;
  maxAge: number;                     // Usually 99
  sexDimensionEnabled: boolean;
  livingStates: string[];             // ["Healthy", "X"]
  parameterRecords: ParameterRecord[];
}

interface ParameterRecord {
  year: number;
  age: number;
  sex?: string | null;
  sourceState?: string | null;        // For transition_hazard
  destState?: string | null;          // For transition_hazard
  state?: string | null;              // For utility_weight
  parameterType: 'transition_hazard' | 'mortality_hazard' | 'utility_weight' | 'birth_count';
  value: number;
  metadata?: Record<string, unknown>;
}
```

### 4.2 Mathematical Utilities

**File:** `src/lib/services/life-table-engine/math.ts`

```typescript
/**
 * Convert annual probability to instantaneous hazard
 * λ = -ln(1 - p) / Δt
 */
export function probabilityToHazard(p: number, deltaT: number = 1.0): number {
  if (p < 0 || p >= 1) {
    throw new Error(`Invalid probability: ${p}. Must be in [0, 1)`);
  }
  if (p === 0) return 0;
  return -Math.log(1 - p) / deltaT;
}

/**
 * Convert hazard back to probability (for validation)
 * p = 1 - e^(-λ * Δt)
 */
export function hazardToProbability(lambda: number, deltaT: number = 1.0): number {
  if (lambda < 0) {
    throw new Error(`Invalid hazard: ${lambda}. Must be >= 0`);
  }
  return 1 - Math.exp(-lambda * deltaT);
}

/**
 * Build 2x2 generator matrix for one-disease model
 *
 * A = [ -(i + mH)    r        ]
 *     [    i      -(r + mX)   ]
 *
 * Column j = flows OUT of state j
 * Row i = flows INTO state i
 */
export function buildTransitionMatrixOneDisease(p: CellParametersOneDisease): number[][] {
  const A = [
    [-(p.incidenceHX + p.mortalityH), p.remissionXH],
    [p.incidenceHX, -(p.remissionXH + p.mortalityX)]
  ];
  return A;
}

/**
 * Build n×n generator matrix for multiple disease states
 */
export function buildGeneratorMatrix(
  livingHazards: number[][],   // [source][dest] = hazard
  mortalityHazards: number[]   // [state] = mortality hazard
): number[][] {
  const n = mortalityHazards.length;
  const A: number[][] = Array(n).fill(null).map(() => Array(n).fill(0));

  for (let source = 0; source < n; source++) {
    let outRate = mortalityHazards[source];

    for (let dest = 0; dest < n; dest++) {
      if (dest === source) continue;
      const hazard = livingHazards[source][dest];
      if (hazard < 0) throw new Error(`Invalid hazard: ${hazard}`);
      A[dest][source] = hazard;
      outRate += hazard;
    }

    A[source][source] = -outRate;
  }

  return A;
}

/**
 * Matrix exponential using mathjs or custom implementation
 * For 2x2, can use closed-form solution
 */
export function matrixExponential(A: number[][]): number[][] {
  // Use mathjs: import { expm } from 'mathjs'
  // return expm(A);
  // Placeholder - implement with mathjs library
  throw new Error('Implement with mathjs library');
}

/**
 * Matrix-vector multiplication
 */
export function matrixVectorMultiply(M: number[][], v: number[]): number[] {
  const n = v.length;
  const result = Array(n).fill(0);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      result[i] += M[i][j] * v[j];
    }
  }
  return result;
}

/**
 * Scale matrix by scalar
 */
export function scaleMatrix(A: number[][], scalar: number): number[][] {
  return A.map(row => row.map(val => val * scalar));
}
```

### 4.3 Cell Solver with Quadrature Integration

**File:** `src/lib/services/life-table-engine/solver.ts`

```typescript
/**
 * Solve one age-year cell: propagate state and integrate person-time
 *
 * Uses matrix exponential for end-of-year state:
 *   y(1) = e^A · y(0)
 *
 * Uses numerical quadrature (trapezoid rule) for person-time:
 *   Lj = ∫₀¹ yj(τ) dτ
 */
export function solveCell(
  y0: number[],
  A: number[][],
  utilities: number[],
  nQuadrature: number = 64
): CellResult {
  const n = y0.length;

  // Compute end-of-year state: y1 = e^A · y0
  const M = matrixExponential(A);
  const y1 = matrixVectorMultiply(M, y0);

  // Integrate person-time using trapezoid rule
  const dt = 1.0 / nQuadrature;
  const statePersonTime = Array(n).fill(0);

  for (let k = 0; k <= nQuadrature; k++) {
    const tau = k * dt;
    const Atau = scaleMatrix(A, tau);
    const Mtau = matrixExponential(Atau);
    const yt = matrixVectorMultiply(Mtau, y0);

    // Trapezoid rule weights
    const weight = (k === 0 || k === nQuadrature) ? 0.5 : 1.0;

    for (let j = 0; j < n; j++) {
      statePersonTime[j] += weight * yt[j];
    }
  }

  // Scale by dt
  for (let j = 0; j < n; j++) {
    statePersonTime[j] *= dt;
  }

  // Utility-adjusted person-time: L* = Σ(utility[j] * personTime[j])
  let utilityAdjustedPersonTime = 0;
  for (let j = 0; j < n; j++) {
    utilityAdjustedPersonTime += utilities[j] * statePersonTime[j];
  }

  // Deaths by mass balance
  const startAlive = y0.reduce((a, b) => a + b, 0);
  const endAlive = y1.reduce((a, b) => a + b, 0);
  const deathsDuringInterval = startAlive - endAlive;

  return {
    year: 0,  // Set by caller
    age: 0,   // Set by caller
    startState: y0,
    endState: y1,
    statePersonTime,
    utilityAdjustedPersonTime,
    deathsDuringInterval
  };
}
```

### 4.4 Annual Simulation Loop

**File:** `src/lib/services/life-table-engine/simulation.ts`

```typescript
/**
 * Run one scenario over all years and ages
 */
export function runScenario(
  scenarioId: string,
  initialPopulation: PopulationState[],  // By age
  parameterCube: ParameterCube,
  birthsByYear: number[]
): ScenarioResult {
  const NUM_YEARS = parameterCube.horizonYears;
  const NUM_AGES = parameterCube.maxAge + 1;
  const nStates = parameterCube.livingStates.length;

  // Population grid: [year][age]
  const population: PopulationState[][] = Array(NUM_YEARS + 1)
    .fill(null)
    .map(() => Array(NUM_AGES).fill(null));

  // Initialize year 0
  for (let age = 0; age < NUM_AGES; age++) {
    population[0][age] = initialPopulation[age];
  }

  const results: CellResult[] = [];
  let totalHLY = 0;

  for (let year = 0; year < NUM_YEARS; year++) {
    const endStateThisYear: PopulationState[] = [];

    for (let age = 0; age < NUM_AGES; age++) {
      const y0 = population[year][age].living;
      const params = getCellParameters(parameterCube, year, age);

      // Build transition matrix
      let A: number[][];
      let utilities: number[];

      if (nStates === 2) {
        A = buildTransitionMatrixOneDisease(params);
        utilities = [params.utilityH, params.utilityX];
      } else {
        A = buildGeneratorMatrix(params.livingHazards, params.mortalityHazards);
        utilities = params.utilities;
      }

      // Solve cell
      const cell = solveCell(y0, A, utilities);
      cell.year = year;
      cell.age = age;

      results.push(cell);
      totalHLY += cell.utilityAdjustedPersonTime;

      endStateThisYear[age] = { living: cell.endState };
    }

    // Ageing and births for next year
    if (year < NUM_YEARS - 1) {
      // Births enter age 0
      population[year + 1][0] = {
        living: [birthsByYear[year + 1], 0]  // All newborns healthy
      };

      // Age a survivors become age a+1
      for (let age = 0; age < NUM_AGES - 1; age++) {
        population[year + 1][age + 1] = endStateThisYear[age];
      }

      // Terminal age: no survivors beyond age 99
      population[year + 1][NUM_AGES - 1] = {
        living: Array(nStates).fill(0)
      };
    }
  }

  return {
    scenarioId,
    totalHLY,
    cells: results
  };
}

/**
 * Compare baseline and intervention scenarios
 */
export function compareScenarios(
  baseResult: ScenarioResult,
  interventionResult: ScenarioResult
): { hlyGained: number; qalyGained: number; dalysAverted: number } {
  const hlyGained = interventionResult.totalHLY - baseResult.totalHLY;

  return {
    hlyGained,
    qalyGained: hlyGained,      // Under enforced assumptions
    dalysAverted: hlyGained     // Under enforced assumptions
  };
}
```

### 4.5 Intervention Effect Application

**File:** `src/lib/services/life-table-engine/intervention.ts`

```typescript
/**
 * Create intervention parameter cube by modifying baseline
 */
export function applyIntervention(
  baselineCube: ParameterCube,
  intervention: {
    targetParameter: 'incidence' | 'mortality' | 'remission' | 'disability';
    efficacy: number;
    coverageRate: number;
    implementationFactor: number;
    onsetYear: number;
    rampUpYears: number;
  }
): ParameterCube {
  const interventionCube = JSON.parse(JSON.stringify(baselineCube));
  interventionCube.scenarioId = `${baselineCube.scenarioId}-intervention`;

  for (const record of interventionCube.parameterRecords) {
    const yearsActive = record.year - intervention.onsetYear;
    if (yearsActive < 0) continue;

    const rampUpFactor = Math.min(1, yearsActive / Math.max(1, intervention.rampUpYears));
    const effectiveReduction =
      intervention.efficacy *
      intervention.coverageRate *
      intervention.implementationFactor *
      rampUpFactor;

    // Apply reduction based on target
    if (intervention.targetParameter === 'incidence' &&
        record.parameterType === 'transition_hazard' &&
        record.sourceState === 'Healthy' && record.destState === 'X') {
      record.value *= (1 - effectiveReduction);
    }

    if (intervention.targetParameter === 'mortality' &&
        record.parameterType === 'mortality_hazard' &&
        record.sourceState === 'X') {
      // Reduce excess mortality (move RR toward 1)
      // This requires knowing baseline healthy mortality
      record.value *= (1 - effectiveReduction);
    }

    if (intervention.targetParameter === 'remission' &&
        record.parameterType === 'transition_hazard' &&
        record.sourceState === 'X' && record.destState === 'Healthy') {
      record.value *= (1 + effectiveReduction);
    }

    if (intervention.targetParameter === 'disability' &&
        record.parameterType === 'utility_weight' &&
        record.state === 'X') {
      // Increase utility (reduce disability)
      const currentDisability = 1 - record.value;
      const newDisability = currentDisability * (1 - effectiveReduction);
      record.value = 1 - newDisability;
    }
  }

  return interventionCube;
}
```

### 4.6 Add mathjs Dependency

**Package:** Add to `package.json`

```bash
npm install mathjs
```

Usage:
```typescript
import { expm, matrix, multiply } from 'mathjs';

export function matrixExponential(A: number[][]): number[][] {
  const result = expm(matrix(A));
  return result.toArray() as number[][];
}
```

---

## Phase 5: API Integration

### 5.1 Update simulation endpoint

**File:** `src/app/api/simulation/[projectId]/simulate/route.ts`

- Use new life table engine instead of simplified calculator
- Build parameter cube from project data
- Convert probabilities to hazards using `probabilityToHazard()`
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

### 7.1 Unit Tests

**File:** `src/lib/services/life-table-engine/__tests__/math.test.ts`

| Target | Expected Behavior |
|--------|-------------------|
| `probabilityToHazard()` | p=0 → λ=0; 0<p<1 returns finite positive hazard; p<0 or p≥1 throws |
| `hazardToProbability()` | Numerically consistent with `probabilityToHazard()` within tolerance |
| `buildTransitionMatrixOneDisease()` | Generated A matches intended matrix layout and sign convention |
| `buildGeneratorMatrix()` | Off-diagonals ≥ 0; diagonals ≤ 0; column outflow = |diagonal| |
| Utility transform | uX = 1 − dX enforced correctly; utility bounds validated |
| Quadrature integrator | For simple fixed test system, matches trusted reference ± tolerance |
| Matrix exponential | e^0 = I; zero matrix propagation leaves state unchanged |
| Mass balance | deaths = start_alive - end_alive within tolerance |
| Terminal age rule | Age 99 handling prevents survivor carry-over beyond age 100 |

### 7.2 Integration Tests

**File:** `src/lib/services/life-table-engine/__tests__/integration.test.ts`

- **Parameter cube parsing:** Load valid cube, reject malformed records, detect missing required dimensions
- **Scenario compilation:** Convert evidence-derived values into complete runtime cube with no missing cells
- **Per-cell solve:** Build A, call expm, integrate person-time, confirm result is internally consistent
- **Annual ageing:** Verify age a survivors become age a+1 next year, births populate age 0 only
- **Baseline/intervention alignment:** Ensure both scenarios compile into identical structural shapes

### 7.3 Acceptance Tests

**File:** `src/lib/services/life-table-engine/__tests__/acceptance.test.ts`

- **Identity test:** If baseline and intervention parameters are identical, HLY gained = 0
- **Beneficial mortality reduction:** If intervention lowers mortality with all else equal, HLY gained ≥ 0
- **Beneficial disability reduction:** If utility in disease state increases with all else equal, HLY gained ≥ 0
- **No-remission limit:** If remission = 0, model runs and transitions behave consistently
- **No-incidence limit:** If incidence = 0, healthy people do not enter disease state
- **Complementarity check:** HLY gained = QALYs gained = DALYs averted (under enforced assumptions)
- **Reproducibility:** Identical inputs, code version, environment → identical outputs

### 7.4 Numerical Diagnostics

Add runtime assertions:
- No living-state occupancy becomes materially negative (beyond floating-point tolerance)
- No utility-adjusted person-time exceeds raw person-time when utilities ∈ [0, 1]
- Total alive at end + deaths during interval = total alive at start (± tolerance)
- Small perturbations of input hazards produce smooth perturbations of outputs

### 7.5 Golden Test Fixtures

**File:** `src/lib/services/life-table-engine/__tests__/fixtures/`

Create hand-checkable test cases:
- `single-cell.json` - One age, one year, verify exact calculations
- `small-grid.json` - 5 ages × 5 years, verify ageing and transitions
- `georgia-tobacco.json` - Full scenario, should get ~12,000-18,000 HLY
- `kenya-salt.json` - Full scenario, should get ~25,000-40,000 HLY

Store expected outputs with tolerance ranges rather than exact equality.

### 7.6 Validation with Client

- Run simulations for all examples in client documents
- Compare results with expected ranges
- Get sign-off before production deployment

---

## Implementation Order

| Phase | Description | Status |
|-------|-------------|--------|
| 1 | Database schema updates | |
| 2 | Life table data integration | |
| 3 | Form Section 4b | |
| 4 | Life table calculation engine (matrix exponential + quadrature) | |
| 5 | API integration | |
| 6 | Enhanced report output | |
| 7 | Testing & validation (full checklist) | |

---

## Files to Create

| File | Purpose |
|------|---------|
| `src/lib/data/life-tables/index.ts` | Life table types and exports |
| `src/lib/data/life-tables/un-wpp-2024.json` | UN mortality data |
| `src/lib/services/life-table-data.ts` | Life table data access |
| `src/lib/services/life-table-engine/types.ts` | Core types (Parameter Cube, CellResult, etc.) |
| `src/lib/services/life-table-engine/math.ts` | Mathematical utilities (hazard transform, matrix builders) |
| `src/lib/services/life-table-engine/solver.ts` | Cell solver with quadrature |
| `src/lib/services/life-table-engine/simulation.ts` | Annual simulation loop |
| `src/lib/services/life-table-engine/intervention.ts` | Intervention effect application |
| `src/lib/services/life-table-engine/index.ts` | Public API exports |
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
| `package.json` | Add mathjs dependency |
| `CLAUDE.md` | Document new architecture |

---

## Dependencies

Add to `package.json`:
```json
{
  "dependencies": {
    "mathjs": "^12.0.0"
  }
}
```

---

## Mathematical Reference

### Generator Matrix (One Disease State)

```
A(a,t) = [ -(i + mH)    r        ]
         [    i      -(r + mX)   ]
```

Where:
- i = incidence hazard (Healthy → Diseased)
- r = remission hazard (Diseased → Healthy)
- mH = mortality hazard for healthy
- mX = mortality hazard for diseased (= mH × RR)

### State Propagation

```
y(1) = e^A · y(0)
```

### Person-Time Integration (Trapezoid Rule)

```
Lj = ∫₀¹ yj(τ) dτ ≈ Δτ · Σₖ wₖ · yj(τₖ)
```

Where:
- Δτ = 1/N (N = 64 quadrature points)
- wₖ = 0.5 for k = 0, N; 1.0 otherwise
- yj(τₖ) = [e^(A·τₖ) · y0]j

### Utility-Adjusted Person-Time

```
L* = Σⱼ uⱼ · Lⱼ
```

Where uH = 1.0, uX = 1 - disabilityWeight

### Probability to Hazard Conversion

```
λ = -ln(1 - p) / Δt
```

For annual data, Δt = 1, so λ = -ln(1 - p)

---

## Risk Mitigation

1. **UN Data Format** - Download and validate data format before building
2. **Performance** - Matrix exponential called (100 ages × 100 years × 64 quadrature) = 640,000 times; may need optimization
3. **Backwards Compatibility** - Keep simplified calculator as fallback option
4. **Data Accuracy** - Validate against client-provided worked examples before release
5. **Numerical Stability** - Test with edge cases (very high/low hazards, zero values)

---

## Reference Documents

- `client-docs/multistate_lifetable_notes.pdf` - Detailed implementation notes (16 pages)
- `client-docs/impl_supplement.pdf` - Pseudocode, JSON schema, test checklist (12 pages)
