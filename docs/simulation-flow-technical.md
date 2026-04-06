# Simulation Flow: From Input to Output
## Complete Technical Documentation

This document traces every input value through the simulation engine, showing exactly how data is transformed at each stage to produce the final results.

---

## Table of Contents

1. [Overview](#1-overview)
2. [Stage 1: Form Inputs](#2-stage-1-form-inputs)
3. [Stage 2: AI Parameter Estimation](#3-stage-2-ai-parameter-estimation)
4. [Stage 3: Population Initialization](#4-stage-3-population-initialization)
5. [Stage 4: Parameter Cube Construction](#5-stage-4-parameter-cube-construction)
6. [Stage 5: Intervention Application](#6-stage-5-intervention-application)
7. [Stage 6: Cell Solver (Matrix Exponential)](#7-stage-6-cell-solver)
8. [Stage 7: Annual Simulation Loop](#8-stage-7-annual-simulation-loop)
9. [Stage 8: Scenario Comparison](#9-stage-8-scenario-comparison)
10. [Stage 9: Economic Calculations](#10-stage-9-economic-calculations)
11. [Complete Worked Example](#11-complete-worked-example)

---

## 1. Overview

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                         SIMULATION PIPELINE                                  │
└─────────────────────────────────────────────────────────────────────────────┘

   FORM INPUTS          AI ESTIMATION         INITIALIZATION
  ┌───────────┐        ┌───────────┐         ┌───────────┐
  │ Country   │        │ Prevalence│         │ Population│
  │ Disease   │   ──►  │ Incidence │   ──►   │ by Age    │
  │ Population│        │ Mortality │         │ [H, X]    │
  │ Budget    │        │ Disability│         │           │
  └───────────┘        └───────────┘         └───────────┘
                              │                     │
                              ▼                     ▼
                       ┌─────────────────────────────────┐
                       │      PARAMETER CUBE              │
                       │  (year × age × parameter)        │
                       └─────────────────────────────────┘
                              │
           ┌──────────────────┴──────────────────┐
           ▼                                     ▼
    ┌─────────────┐                       ┌─────────────┐
    │  BASELINE   │                       │INTERVENTION │
    │   CUBE      │                       │    CUBE     │
    └─────────────┘                       └─────────────┘
           │                                     │
           ▼                                     ▼
    ┌─────────────┐                       ┌─────────────┐
    │  RUN        │                       │  RUN        │
    │  SCENARIO   │                       │  SCENARIO   │
    └─────────────┘                       └─────────────┘
           │                                     │
           └──────────────┬──────────────────────┘
                          ▼
                   ┌─────────────┐
                   │  COMPARE    │
                   │  SCENARIOS  │
                   └─────────────┘
                          │
                          ▼
                   ┌─────────────┐
                   │  ECONOMIC   │
                   │  OUTPUT     │
                   └─────────────┘
```

---

## 2. Stage 1: Form Inputs

The user provides the following inputs through the web form:

### 2.1 Basic Project Information

| Field | Type | Example | Description |
|-------|------|---------|-------------|
| `country` | String | `"KE"` | ISO country code |
| `disease` | String | `"cardiovascular"` | Target disease/condition |
| `targetPopulation` | Number | `500,000` | Number of people targeted |
| `ageMin` | Number | `25` | Minimum age in target range |
| `ageMax` | Number | `65` | Maximum age in target range |

### 2.2 Intervention Parameters

| Field | Type | Example | Description |
|-------|------|---------|-------------|
| `interventionType` | String | `"salt_reduction"` | Type of intervention |
| `efficacy` | Number | `0.08` | Expected reduction (8%) |
| `coverageRate` | Number | `0.60` | Population coverage (60%) |
| `implementationFactor` | Number | `0.90` | Real-world effectiveness (90%) |
| `onsetYear` | Number | `1` | Year intervention starts |
| `rampUpYears` | Number | `3` | Years to full effect |

### 2.3 Economic & Timeline

| Field | Type | Example | Description |
|-------|------|---------|-------------|
| `budgetUsd` | Number | `2,100,000` | Total program budget |
| `horizonYears` | Number | `50` | Simulation time horizon |
| `discountRate` | Number | `0.03` | Annual discount rate (3%) |

### Data Source
```
┌─────────────────────────────────────────────────────────────┐
│  SOURCE: User Input via Web Form                            │
│  VALIDATION: Zod schema in project-schema.ts                │
│  STORAGE: Prisma database (Project model)                   │
└─────────────────────────────────────────────────────────────┘
```

---

## 3. Stage 2: AI Parameter Estimation

The AI service fills in epidemiological parameters that the user may not know.

### 3.1 Parameters Estimated by AI

| Parameter | Symbol | Example | Data Sources |
|-----------|--------|---------|--------------|
| Prevalence | `P` | `0.273` | GBD, WHO, national surveys |
| Incidence Rate | `i` (prob) | `0.05` | GBD, published studies |
| Remission Rate | `r` (prob) | `0.02` | Clinical literature |
| Mortality Relative Risk | `RR` | `1.8` | Meta-analyses, cohort studies |
| Disability Weight | `DW` | `0.32` | GBD disability weights |
| VSLY | `VSLY` | `$42,000` | Economic studies, GDP-based |

### 3.2 AI Estimation Flow

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                         AI ESTIMATION PIPELINE                               │
└─────────────────────────────────────────────────────────────────────────────┘

     User Inputs                    AI Service                    Outputs
  ┌──────────────┐              ┌──────────────┐              ┌──────────────┐
  │ Country: KE  │              │              │              │ Prevalence:  │
  │ Disease: CVD │    ──────►   │  OpenAI      │   ──────►    │   0.273      │
  │ Age: 25-65   │              │  GPT-4o      │              │ Incidence:   │
  └──────────────┘              │              │              │   0.05       │
                                │  + Evidence  │              │ Disability:  │
                                │    Search    │              │   0.32       │
                                └──────────────┘              └──────────────┘
                                       │
                                       ▼
                           ┌─────────────────────┐
                           │  Data Sources:      │
                           │  • WHO databases    │
                           │  • GBD 2019         │
                           │  • PubMed studies   │
                           │  • National surveys │
                           └─────────────────────┘
```

### 3.3 Provenance Tracking

Each parameter is tagged with its source:

```typescript
{
  parameter: "prevalence",
  value: 0.273,
  source: "AI_ESTIMATED",
  confidence: "MEDIUM",
  reference: "GBD 2019, Kenya CVD prevalence ages 25-65"
}
```

**Source Types:**
- `GBD` - Global Burden of Disease database
- `WHO` - World Health Organization
- `AI_ESTIMATED` - AI estimation with cited sources
- `USER_OVERRIDE` - User-provided value

---

## 4. Stage 3: Population Initialization

### 4.1 Age Distribution Lookup

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  INPUT:  country = "KE", targetPopulation = 500,000                         │
│  SOURCE: UN World Population Prospects (built-in data)                      │
└─────────────────────────────────────────────────────────────────────────────┘
```

**Formula:**
```
popAtAge[a] = targetPopulation × ageDistribution[country][a]
```

Where `ageDistribution[country][a]` is the proportion of population at age `a` (sums to 1.0).

### 4.2 Initial State Distribution

For each age `a` from 0 to 99:

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  IF age is WITHIN target range [ageMin, ageMax]:                            │
│                                                                              │
│      H[a] = popAtAge[a] × (1 - prevalence)     ← Healthy                    │
│      X[a] = popAtAge[a] × prevalence           ← Diseased                   │
│                                                                              │
│  IF age is OUTSIDE target range:                                             │
│                                                                              │
│      H[a] = popAtAge[a]                        ← All healthy                │
│      X[a] = 0                                  ← No disease                  │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 4.3 Example Calculation

```
Country: Kenya (KE)
Target Population: 500,000
Prevalence: 0.273 (27.3%)
Age Range: 25-65

Age 30:
  ageDistribution[KE][30] = 0.018 (1.8% of population)
  popAtAge[30] = 500,000 × 0.018 = 9,000 people

  Since 30 is in [25, 65]:
    H[30] = 9,000 × (1 - 0.273) = 6,543 healthy
    X[30] = 9,000 × 0.273 = 2,457 diseased

Age 10:
  popAtAge[10] = 500,000 × 0.022 = 11,000 people

  Since 10 is NOT in [25, 65]:
    H[10] = 11,000 healthy
    X[10] = 0 diseased
```

### 4.4 Output Data Structure

```typescript
PopulationState[] = [
  { age: 0,  living: [H₀, X₀] },
  { age: 1,  living: [H₁, X₁] },
  ...
  { age: 99, living: [H₉₉, X₉₉] }
]
```

---

## 5. Stage 4: Parameter Cube Construction

The parameter cube holds all simulation parameters indexed by (year, age, parameter_type).

### 5.1 Probability to Hazard Conversion

**Why convert?** The multi-state model uses continuous-time hazard rates, but input data is often in annual probabilities.

**Formula:**
```
λ = -ln(1 - p)
```

Where:
- `p` = annual probability (input)
- `λ` = instantaneous hazard rate (used in model)

**Example:**
```
Incidence probability: p = 0.05 (5% annual)
Incidence hazard: λ = -ln(1 - 0.05) = -ln(0.95) = 0.0513

Verification: p = 1 - e^(-λ) = 1 - e^(-0.0513) = 0.05 ✓
```

### 5.2 Hazard Rate Calculations

For each (year, age) cell:

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  TRANSITION HAZARDS                                                          │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  Incidence (H → X):    λ_HX = -ln(1 - incidenceRate)                        │
│                                                                              │
│  Remission (X → H):    λ_XH = -ln(1 - remissionRate)                        │
│                                                                              │
├─────────────────────────────────────────────────────────────────────────────┤
│  MORTALITY HAZARDS                                                           │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  Background mortality: μ_base = getMortalityRate(country, age, sex)         │
│                                  └─── SOURCE: WHO Life Tables               │
│                                                                              │
│  Healthy mortality:    μ_H = -ln(1 - μ_base)                                │
│                                                                              │
│  Diseased mortality:   μ_X = μ_H × mortalityRelativeRisk                    │
│                                                                              │
├─────────────────────────────────────────────────────────────────────────────┤
│  TERMINAL AGE RULE (age = 99)                                                │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  μ_H = μ_X = 10.0   (forces ~99.995% mortality, no survivors beyond 100)   │
│                                                                              │
├─────────────────────────────────────────────────────────────────────────────┤
│  UTILITY WEIGHTS                                                             │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  Healthy utility:      u_H = 1.0                                            │
│                                                                              │
│  Diseased utility:     u_X = 1 - disabilityWeight                           │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 5.3 Example Cube Record

```typescript
{
  year: 0,
  age: 30,
  parameterType: "transition_hazard",
  sourceState: "Healthy",
  destState: "X",
  value: 0.0513  // incidence hazard
}
```

### 5.4 Complete Cube Structure

```
Parameter Cube Dimensions:
├── Years: 0 to (horizonYears - 1)
├── Ages: 0 to 99
└── Parameters per cell:
    ├── transition_hazard (H → X): incidence
    ├── transition_hazard (X → H): remission
    ├── mortality_hazard (H): μ_H
    ├── mortality_hazard (X): μ_X
    ├── utility_weight (H): u_H = 1.0
    └── utility_weight (X): u_X

Total records = horizonYears × 100 ages × 6 parameters
Example: 50 years × 100 ages × 6 = 30,000 records
```

---

## 6. Stage 5: Intervention Application

The intervention modifies the baseline cube to create the intervention scenario.

### 6.1 Effective Reduction Calculation

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  EFFECTIVE REDUCTION FORMULA                                                 │
│                                                                              │
│  effectiveReduction = efficacy × coverage × implementation × rampUp         │
│                                                                              │
│  Where:                                                                      │
│    efficacy           = intervention effectiveness (e.g., 0.08 = 8%)        │
│    coverage           = population reached (e.g., 0.60 = 60%)               │
│    implementation     = real-world factor (e.g., 0.90 = 90%)                │
│    rampUp             = time-based scaling (0 to 1)                         │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 6.2 Ramp-Up Factor

```
             yearsActive
rampUp = ─────────────────
            rampUpYears

Where:
  yearsActive = currentYear - onsetYear

Constraints:
  - If yearsActive < 0: rampUp = 0 (not started)
  - If yearsActive >= rampUpYears: rampUp = 1 (full effect)
```

**Example Timeline (onset=1, rampUp=3):**

| Year | yearsActive | rampUp Factor | Effect |
|------|-------------|---------------|--------|
| 0 | -1 | 0.00 | No intervention |
| 1 | 0 | 0.00 | Starts (0%) |
| 2 | 1 | 0.33 | 33% of full |
| 3 | 2 | 0.67 | 67% of full |
| 4 | 3 | 1.00 | Full effect |
| 5+ | 4+ | 1.00 | Full effect |

### 6.3 Parameter Modification by Target

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  TARGET: "incidence"                                                         │
│  Reduces H → X transition hazard                                             │
│                                                                              │
│  λ_HX_new = λ_HX_baseline × (1 - effectiveReduction)                        │
│                                                                              │
│  Example:                                                                    │
│    λ_HX_baseline = 0.0513                                                   │
│    effectiveReduction = 0.08 × 0.60 × 0.90 × 1.0 = 0.0432                   │
│    λ_HX_new = 0.0513 × (1 - 0.0432) = 0.0491                                │
└─────────────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────────┐
│  TARGET: "mortality"                                                         │
│  Reduces diseased state mortality                                            │
│                                                                              │
│  μ_X_new = μ_X_baseline × (1 - effectiveReduction)                          │
└─────────────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────────┐
│  TARGET: "remission"                                                         │
│  Increases X → H transition hazard                                           │
│                                                                              │
│  λ_XH_new = λ_XH_baseline × (1 + effectiveReduction)                        │
└─────────────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────────┐
│  TARGET: "disability"                                                        │
│  Increases diseased utility (reduces disability)                             │
│                                                                              │
│  currentDisability = 1 - u_X_baseline                                       │
│  newDisability = currentDisability × (1 - effectiveReduction)               │
│  u_X_new = 1 - newDisability                                                │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 7. Stage 6: Cell Solver (Matrix Exponential)

Each (year, age) cell is solved using the matrix exponential method.

### 7.1 Generator Matrix Construction

The 2×2 generator matrix `A` for the one-disease model:

```
      ┌                           ┐
      │  -(λ_HX + μ_H)    λ_XH    │
  A = │                           │
      │     λ_HX      -(λ_XH + μ_X)│
      └                           ┘

Where:
  λ_HX = incidence hazard (H → X)
  λ_XH = remission hazard (X → H)
  μ_H  = healthy mortality hazard
  μ_X  = diseased mortality hazard

Matrix interpretation:
  - Diagonal: negative sum of all outflows from that state
  - Off-diagonal: inflows from other living states
  - Deaths are implicit (outflow to absorbing state)
```

### 7.2 State Propagation

**The Core Equation:**
```
y(t) = e^(A·t) · y(0)
```

For one year (t = 1):
```
y(1) = e^A · y(0)

Where:
  y(0) = [H₀, X₀]  (starting population)
  y(1) = [H₁, X₁]  (ending population)
  e^A  = matrix exponential
```

### 7.3 Person-Time Integration (Trapezoid Quadrature)

To calculate HLY, we need person-time in each state throughout the year.

**64-Point Trapezoid Rule:**

```
                    N
Person-Time[j] ≈   Σ   w_k · y_j(τ_k)
                  k=0

Where:
  N = 64 (quadrature points)
  τ_k = k/N (time fractions: 0, 1/64, 2/64, ..., 1)
  w_k = 1/N for interior points, 1/(2N) for endpoints
  y_j(τ) = j-th component of e^(A·τ) · y(0)
```

### 7.4 HLY Calculation

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  HEALTHY LIFE YEARS (HLY) FOR ONE CELL                                      │
│                                                                              │
│  HLY = u_H × PersonTime_H + u_X × PersonTime_X                              │
│                                                                              │
│  Where:                                                                      │
│    u_H = 1.0 (healthy utility)                                              │
│    u_X = 1 - disabilityWeight (diseased utility)                            │
│    PersonTime_H = time spent in healthy state                               │
│    PersonTime_X = time spent in diseased state                              │
│                                                                              │
│  Example:                                                                    │
│    PersonTime_H = 900 person-years                                          │
│    PersonTime_X = 80 person-years                                           │
│    u_X = 0.68                                                               │
│                                                                              │
│    HLY = (1.0 × 900) + (0.68 × 80) = 900 + 54.4 = 954.4 HLY                 │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 7.5 Deaths Calculation (Mass Balance)

```
Deaths = StartAlive - EndAlive
       = (H₀ + X₀) - (H₁ + X₁)
```

---

## 8. Stage 7: Annual Simulation Loop

### 8.1 Loop Structure

```python
FOR year = 0 TO horizonYears - 1:

    FOR age = 0 TO 99:

        # 1. Get population at (year, age)
        y0 = population[year][age]

        # 2. Get cell parameters
        params = getCellParameters(cube, year, age)

        # 3. Build generator matrix
        A = buildMatrix(params)

        # 4. Solve cell (matrix exponential + quadrature)
        result = solveCell(y0, A, utilities)

        # 5. Accumulate HLY
        totalHLY += result.hly
        yearlyHLY[year] += result.hly

        # 6. Store end state
        endStates[age] = result.endState

    # AGEING STEP (for next year)
    IF year < horizonYears - 1:

        # Births enter at age 0
        population[year+1][0] = [births, 0]

        # Survivors age: age a → age a+1
        FOR age = 0 TO 98:
            population[year+1][age+1] = endStates[age]

        # Age 99 survivors do NOT carry forward (terminal age)
```

### 8.2 Ageing Mechanics Diagram

```
Year 0:                          Year 1:
┌──────────────────────┐        ┌──────────────────────┐
│ Age 0:  [1000, 0]    │   ──►  │ Age 0:  [births, 0]  │  ← New births
│ Age 1:  [950, 50]    │   ──►  │ Age 1:  survivors(0) │  ← From age 0
│ Age 2:  [900, 100]   │   ──►  │ Age 2:  survivors(1) │  ← From age 1
│ ...                  │        │ ...                  │
│ Age 98: [100, 50]    │   ──►  │ Age 98: survivors(97)│  ← From age 97
│ Age 99: [50, 30]     │   ──►  │ Age 99: survivors(98)│  ← From age 98
└──────────────────────┘        └──────────────────────┘
                                        │
                                        ▼
                                  Age 99 survivors
                                  face terminal mortality
                                  (no age 100+)
```

### 8.3 Discounting

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  DISCOUNTING FORMULA                                                         │
│                                                                              │
│  discountedHLY[year] = undiscountedHLY[year] × (1 + r)^(-year)              │
│                                                                              │
│  Where r = discount rate (e.g., 0.03 = 3%)                                  │
│                                                                              │
│  Example (r = 3%):                                                          │
│    Year 0: factor = 1.000                                                   │
│    Year 1: factor = 0.971                                                   │
│    Year 5: factor = 0.863                                                   │
│    Year 10: factor = 0.744                                                  │
│    Year 20: factor = 0.554                                                  │
│    Year 50: factor = 0.228                                                  │
│                                                                              │
│  Why discount? Future health benefits are valued less than immediate ones.  │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 9. Stage 8: Scenario Comparison

### 9.1 Running Both Scenarios

```
                    SAME                         SAME
                 Population                   Population
                     │                            │
                     ▼                            ▼
              ┌─────────────┐              ┌─────────────┐
              │  BASELINE   │              │INTERVENTION │
              │    CUBE     │              │    CUBE     │
              └─────────────┘              └─────────────┘
                     │                            │
                     ▼                            ▼
              ┌─────────────┐              ┌─────────────┐
              │  Scenario   │              │  Scenario   │
              │   Loop      │              │   Loop      │
              └─────────────┘              └─────────────┘
                     │                            │
                     ▼                            ▼
              ┌─────────────┐              ┌─────────────┐
              │totalHLY_base│              │totalHLY_int │
              │deaths_base  │              │deaths_int   │
              │hlyByYear[]  │              │hlyByYear[]  │
              └─────────────┘              └─────────────┘
                     │                            │
                     └────────────┬───────────────┘
                                  ▼
                           ┌─────────────┐
                           │  COMPARISON │
                           └─────────────┘
```

### 9.2 Comparison Calculations

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  IMPACT METRICS                                                              │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  HLY Gained = totalHLY_intervention - totalHLY_baseline                     │
│                                                                              │
│  HLY Gained (Discounted) = discountedHLY_int - discountedHLY_base           │
│                                                                              │
│  Deaths Averted = deaths_baseline - deaths_intervention                      │
│                                                                              │
│  HLY Gained by Year[y] = hlyByYear_int[y] - hlyByYear_base[y]               │
│                                                                              │
│  HLY Gained by Age[a] = hlyByAge_int[a] - hlyByAge_base[a]                  │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 10. Stage 9: Economic Calculations

### 10.1 Final Output Formulas

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  ECONOMIC OUTPUT                                                             │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  Dollar Value = HLY Gained × VSLY                                           │
│                                                                              │
│  Cost per HLY = Budget / HLY Gained                                         │
│                                                                              │
│  Return on Investment = Dollar Value / Budget                               │
│                                                                              │
├─────────────────────────────────────────────────────────────────────────────┤
│  EXAMPLE                                                                     │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  HLY Gained = 287,000                                                       │
│  VSLY = $42,000                                                             │
│  Budget = $2,100,000                                                        │
│                                                                              │
│  Dollar Value = 287,000 × $42,000 = $12,054,000,000                         │
│  Cost per HLY = $2,100,000 / 287,000 = $7.32                                │
│  ROI = $12.05B / $2.1M = 5,740x                                             │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 10.2 Complete Output Structure

```typescript
SimulationOutput = {
  // Primary metrics
  totalHlyGained: 287148.84,
  hlyDiscounted: 136864.86,
  nearTermHly: 19725.81,          // First 10 years only

  // Breakdowns
  hlyByDecade: {
    0: 52340,
    10: 68420,
    20: 71230,
    30: 58120,
    40: 37038
  },

  cohortBreakdown: {
    "0-19": 0,
    "20-39": 45230,
    "40-59": 168420,
    "60-79": 72340,
    "80+": 1158
  },

  yearlyResults: [
    { year: 0, baselineHly: 95230, interventionHly: 95230, hlyGained: 0 },
    { year: 1, baselineHly: 94120, interventionHly: 94580, hlyGained: 460 },
    // ... for all years
  ],

  // Prevention metrics
  casesPreventedTotal: 15420,
  deathsPreventedTotal: 7710,

  // Economic metrics
  dollarValue: 12060251289.77,
  costPerHly: 7.31
}
```

---

## 11. Complete Worked Example

### Kenya Salt Reduction Campaign

#### Step 1: Inputs
```
Country: Kenya (KE)
Disease: Cardiovascular
Target Population: 3,600,000
Age Range: 25-65
Intervention: Salt reduction
Efficacy: 8%
Coverage: 60%
Implementation: 90%
Onset Year: 1
Ramp-up: 3 years
Budget: $2,100,000
Horizon: 50 years
Discount Rate: 3%
```

#### Step 2: AI Estimation
```
Prevalence: 27.3%
Incidence Rate: 5%
Remission Rate: 2%
Mortality RR: 1.8
Disability Weight: 0.32
VSLY: $42,000
```

#### Step 3: Population Initialization
```
Age 40 example (within 25-65):
  popAtAge[40] = 3,600,000 × 0.016 = 57,600
  H[40] = 57,600 × (1 - 0.273) = 41,875
  X[40] = 57,600 × 0.273 = 15,725
```

#### Step 4: Hazard Conversions
```
λ_HX = -ln(1 - 0.05) = 0.0513
λ_XH = -ln(1 - 0.02) = 0.0202
μ_H (age 40) = -ln(1 - 0.003) = 0.0030
μ_X (age 40) = 0.0030 × 1.8 = 0.0054
u_H = 1.0
u_X = 1 - 0.32 = 0.68
```

#### Step 5: Intervention Effect (Year 4, full ramp-up)
```
effectiveReduction = 0.08 × 0.60 × 0.90 × 1.0 = 0.0432
λ_HX_intervention = 0.0513 × (1 - 0.0432) = 0.0491
```

#### Step 6: Generator Matrix (Baseline, Age 40)
```
      ┌                    ┐
A =   │  -0.0543   0.0202  │
      │   0.0513  -0.0256  │
      └                    ┘
```

#### Step 7: Cell Solution
```
y(0) = [41875, 15725]
e^A computed via matrix exponential
y(1) ≈ [39850, 16120]  (after state transitions)

PersonTime_H ≈ 40,860
PersonTime_X ≈ 15,920
HLY = (1.0 × 40860) + (0.68 × 15920) = 51,686
```

#### Step 8: Scenario Comparison (50 years)
```
Baseline Total HLY: 4,523,420
Intervention Total HLY: 4,810,569
─────────────────────────────────
HLY Gained: 287,149
Deaths Averted: 7,710
```

#### Step 9: Economic Output
```
Dollar Value = 287,149 × $42,000 = $12,060,251,290
Cost per HLY = $2,100,000 / 287,149 = $7.31
ROI = 5,743x return on investment
```

---

## Data Source Summary

| Data Type | Source | Location in Code |
|-----------|--------|------------------|
| Age Distribution | UN World Population | `life-table-data/` |
| Mortality Rates | WHO Life Tables | `life-table-data/` |
| Birth Rates | UN Statistics | `life-table-data/` |
| Disease Parameters | AI + GBD + WHO | `ai-baseline.ts` |
| Intervention Efficacy | AI + Literature | `ai-evidence.ts` |
| VSLY | Economic Studies | `ai-baseline.ts` |
| User Inputs | Web Form | `project-schema.ts` |

---

## Formula Reference Card

| Calculation | Formula |
|-------------|---------|
| Probability → Hazard | `λ = -ln(1 - p)` |
| Hazard → Probability | `p = 1 - e^(-λ)` |
| Diseased Mortality | `μ_X = μ_H × RR` |
| Diseased Utility | `u_X = 1 - DW` |
| State Propagation | `y(1) = e^A · y(0)` |
| Cell HLY | `HLY = Σ(u_j × PT_j)` |
| Effective Reduction | `E × C × I × ramp` |
| Discount Factor | `(1 + r)^(-year)` |
| HLY Gained | `HLY_int - HLY_base` |
| Dollar Value | `HLY_gained × VSLY` |
| Cost per HLY | `Budget / HLY_gained` |

---

*Document Version: 1.0 | Life Table Engine v1.0*
