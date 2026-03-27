# AI Impact Calculator - Process Flow

**Purpose:** This document outlines the step-by-step process from project submission to impact calculation. Use this to verify we're aligned on what the system does.

---

## What This System Does (In Simple Terms)

The system answers one question: **"How much good did this health project do?"**

It takes a funded project, simulates two futures (with and without the project), and calculates the difference in healthy life years gained. Then it converts those healthy years into a dollar value.

---

## Two Types of Impact: Prospective vs Validated

The system calculates two distinct types of impact that must be clearly distinguished:

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                    PROSPECTIVE vs VALIDATED IMPACT                          │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  ┌─────────────────────────────┐    ┌─────────────────────────────┐        │
│  │    PROSPECTIVE IMPACT       │    │     VALIDATED IMPACT        │        │
│  │    (Ex-Ante / Forward)      │    │    (Ex-Post / Retrospective)│        │
│  └─────────────────────────────┘    └─────────────────────────────┘        │
│                                                                             │
│  WHEN: Before/during project        WHEN: After milestones verified        │
│                                                                             │
│  INPUTS:                            INPUTS:                                 │
│  • Project details (form)           • Project details                       │
│  • System fetches (GBD, UN)         • Verified indicators                   │
│  • AI finds (literature)            • Milestone reports                     │
│                                     • Observed reach & adherence            │
│                                                                             │
│  OUTPUT:                            OUTPUT:                                 │
│  Expected/projected HLY             Confirmed/adjusted HLY                  │
│                                                                             │
│  ─────────────────────────────────────────────────────────────────────     │
│                                                                             │
│  ⚠️ PROSPECTIVE IMPACT is required for the MVP                             │
│  ⚠️ VALIDATED IMPACT is NOT required for the MVP (future enhancement)      │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Why This Distinction Matters

| Aspect | Prospective Impact | Validated Impact |
|--------|-------------------|------------------|
| **Purpose** | Project planning, funding decisions | Performance accountability, learning |
| **Timing** | Calculated at project start | Updated at each milestone |
| **Data source** | Literature + estimates | Actual observations |
| **Certainty** | Projection with assumptions | Grounded in evidence |
| **MVP Status** | **Required** | Not required |

---

## The Complete Flow: From Form to Impact

```
┌─────────────────────────────────────────────────────────────────────────┐
│                        USER JOURNEY OVERVIEW                            │
└─────────────────────────────────────────────────────────────────────────┘

   STEP 1          STEP 2          STEP 3          STEP 4          STEP 5
  ┌──────┐       ┌──────┐       ┌──────┐       ┌──────┐       ┌──────┐
  │ FILL │  ──►  │FETCH │  ──►  │ FIND │  ──►  │ RUN  │  ──►  │REPORT│
  │ FORM │       │ DATA │       │EFFECT│       │ SIM  │       │      │
  └──────┘       └──────┘       └──────┘       └──────┘       └──────┘

   User fills     System gets    AI finds how    System runs     Final report
   project        baseline       effective the   life table      with HLY and
   details        health data    intervention    simulation      dollar value
                  for country    is
```

---

## Project Logic Model

The system follows a standard project logic framework:

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                           PROJECT LOGIC MODEL                               │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  [ INPUTS ]                                                                 │
│    Resources invested                                                       │
│    (funding, staff, land, equipment)                                        │
│         │                                                                   │
│         ▼                                                                   │
│  [ ACTIVITIES ]                                                             │
│    Actions taken                                                            │
│    (build parks, deliver training, pass laws)                               │
│         │                                                                   │
│         ▼                                                                   │
│  [ OUTPUTS ]                                                                │
│    Immediate deliverables                                                   │
│    (parks built, people trained, laws enacted)                              │
│         │                                                                   │
│         ▼                                                                   │
│  [ OUTCOMES ]                                                               │
│    Changes in behaviour/conditions                                          │
│    (more exercise, less smoking, improved well-being)                       │
│         │                                                                   │
│         ▼                                                                   │
│  [ IMPACT ]                                                                 │
│    Long-term effects                                                        │
│         │                                                                   │
│         ├──► [ PRIMARY IMPACT ] ─── Required for MVP                       │
│         │      Intended, mission-defining change                            │
│         │      (e.g., longer, healthier lives = HLY)                       │
│         │                                                                   │
│         ├──► [ SECONDARY IMPACTS ] ─── Not required for MVP                │
│         │      Open-source, spillover benefits                              │
│         │      (e.g., income gains, leisure time, social ties)             │
│         │                                                                   │
│         └──► [ SYSTEMIC IMPACTS ] ─── Not required for MVP                 │
│                Structural/institutional change                              │
│                (e.g., policies, norms, ecosystems)                         │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## Dependency Graph: Prospective Impact Calculation

This is the core logic for the MVP — how we calculate expected impact before/during the project:

```
┌─────────────────────────────────────────────────────────────────────────────┐
│           PROSPECTIVE IMPACT CALCULATION (Required for MVP)                 │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  PROJECT LOGIC                    EX-ANTE IMPACT CALCULATION                │
│                                                                             │
│  [ INPUTS ]                                                                 │
│       │                                                                     │
│       ▼                                                                     │
│  [ ACTIVITIES ]                                                             │
│       │                                                                     │
│       ▼                                                                     │
│  [ OUTPUTS ]                                                                │
│       │                                                                     │
│       ▼                                                                     │
│  [ OUTCOMES ] ─────────────────► Expected effect size                       │
│       │                          (from literature: efficacy → effectiveness)│
│       │                          e.g., +X% change per treated individual    │
│       ▼                                                                     │
│  [ IMPACT ] ───────────────────► Per-person impact estimate                 │
│                                  (effect size × baseline risk/condition)    │
│                                         │                                   │
│                                         ▼                                   │
│                               Population scaling logic                      │
│                                         │                                   │
│                    ┌────────────────────┼────────────────────┐              │
│                    │                    │                    │              │
│                    ▼                    ▼                    ▼              │
│           Target population    Eligible population    Treated population   │
│              (N_target)        (N_target × elig%)    (N_elig × uptake%)    │
│                                                              │              │
│                                                              ▼              │
│                                              Aggregate ex-ante impact       │
│                                              = per-person × N_treated       │
│                                                              │              │
│                                                              ▼              │
│                                                    PROSPECTIVE HLY          │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## Dependency Graph: Validated Impact Calculation

This shows how milestones and indicators feed into validated impact (not required for MVP):

```
┌─────────────────────────────────────────────────────────────────────────────┐
│           VALIDATED IMPACT CALCULATION (Not Required for MVP)               │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  PROJECT LOGIC          MANAGEMENT LAYER              VALIDATED IMPACT      │
│                                                                             │
│  [ INPUTS ] ──────────► Indicator (budget allocated)                        │
│       │                   └─► Milestone (80% deployed by Q2)                │
│       │                         ├─► Verification document                   │
│       │                         └─► Disbursement trigger                    │
│       ▼                                                                     │
│  [ ACTIVITIES ] ──────► Indicator (# sessions delivered)                    │
│       │                   └─► Milestone (50 sessions by M6)                 │
│       │                         ├─► Verification document                   │
│       │                         └─► Disbursement trigger                    │
│       ▼                                                                     │
│  [ OUTPUTS ] ─────────► Indicator (# people reached)                        │
│       │                   └─► Milestone (10K reached by Y1)                 │
│       │                         ├─► Verification document                   │
│       │                         └─► Disbursement trigger                    │
│       ▼                                                                     │
│  [ OUTCOMES ] ────────► Indicator (% behaviour change)                      │
│       │                   └─► Milestone (+10% within 2 yrs)                 │
│       │                         ├─► Verification document                   │
│       │                         └─► Disbursement trigger                    │
│       ▼                                                                     │
│  [ IMPACT ] ──────────► Indicator (HLY, life expectancy)                    │
│                           └─► Milestone (improvement by Y5)                 │
│                                 ├─► Verification document                   │
│                                 └─► Disbursement trigger                    │
│                                           │                                 │
│                                           ▼                                 │
│                                   VALIDATED HLY                             │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## Data Sources: Who Provides What?

Understanding where each piece of data comes from is critical. There are **three sources**:

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                        DATA SOURCES OVERVIEW                                │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│   ┌─────────────┐      ┌─────────────┐      ┌─────────────┐                │
│   │   USER      │      │   SYSTEM    │      │     AI      │                │
│   │   INPUT     │      │   FETCHES   │      │   FINDS     │                │
│   │   (Form)    │      │   (Auto)    │      │  (Search)   │                │
│   └─────────────┘      └─────────────┘      └─────────────┘                │
│                                                                             │
│   Project details      Baseline health       Intervention                  │
│   only user knows      statistics from       effectiveness                 │
│                        global databases      from research                 │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 1. USER INPUT (From the Project Form)

These are things **only the user knows** - specific to their project:


| Field                    | Example                         | Why User Must Provide                    |
| ------------------------ | ------------------------------- | ---------------------------------------- |
| **Country**              | Georgia                         | Only they know where the project is      |
| **Target Population**    | Adults 25-64                    | Only they know who they're targeting     |
| **Disease Focus**        | Tobacco-related diseases        | Only they know what they're addressing   |
| **Intervention Type**    | Tobacco tax increase            | Only they know what action they're taking|
| **Intervention Details** | Raise tax to 75% of retail price| Specific policy details                  |
| **Timeline**             | 2026-2030                       | When project starts/ends                 |
| **Budget**               | $1.5 million                    | How much funding                         |
| **Milestones**           | "Tax law published"             | Project checkpoints                      |
| **Coverage Inputs**      | See Coverage Section below      | Who will be reached and how effectively  |


### 2. SYSTEM FETCHES (Automatic - From Global Databases)

These are **baseline health statistics** that exist in global databases. The system fetches them automatically based on the user's input (country + disease + age):


| Data                    | What It Is                                      | Source Database               |
| ----------------------- | ----------------------------------------------- | ----------------------------- |
| **Incidence Rate**      | How many people get this disease per year       | IHME Global Burden of Disease |
| **Background Mortality**| General death rate by age in this country       | UN World Population Prospects |
| **Disease Mortality**   | Death rate for people WITH this disease         | IHME GBD                      |
| **Disability Weight**   | How much the disease reduces quality of life    | IHME GBD                      |
| **Population Size**     | Number of people in target age group            | UN Population Data            |
| **Life Table Data**     | Age-specific survival probabilities             | UN WPP / WHO GHO              |


**Example:** When user enters "Georgia" + "Lung Cancer" + "Age 25-64", system fetches:

```
┌─────────────────────────────────────────────────────────────────┐
│  AUTOMATICALLY FETCHED FOR: Georgia, Lung Cancer, Age 25-64   │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  From IHME GBD Database:                                       │
│    • Incidence: 0.0008 (80 per 100,000 get lung cancer/year)  │
│    • Disease mortality: 0.02 (2% of lung cancer patients die) │
│    • Disability weight: 0.32 (32% quality reduction)          │
│    • Relative Risk (mortality): 8.5 (diseased vs healthy)     │
│                                                                 │
│  From UN Population Data:                                      │
│    • Background mortality: 0.0012 (general death rate age 25) │
│    • Population: 1,800,000 adults in age band                 │
│    • Life table: Age-specific μH for ages 0-99                │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### 3. AI FINDS (From Research Literature)

The AI searches for **intervention effectiveness** - how much does THIS specific intervention reduce disease?


| What AI Searches For  | Example Finding                              |
| --------------------- | -------------------------------------------- |
| **Effect Size**       | "Tobacco tax reduces smoking by 10%"         |
| **Evidence Source**   | WHO MPOWER reports, Cochrane reviews         |
| **Confidence Level**  | High/Medium/Low based on study quality       |


**Example:** When user enters "Tobacco Tax" intervention, AI searches and finds:

```
┌─────────────────────────────────────────────────────────────────┐
│  AI EVIDENCE SEARCH RESULT                                     │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  Query: "Effect of tobacco taxation on disease incidence"      │
│                                                                 │
│  Finding: "A 10% price increase reduces smoking by 4-8%"       │
│  Source: WHO MPOWER Technical Report 2021                      │
│                                                                 │
│  → For 40% price increase = ~10% reduction                    │
│  → Incidence Multiplier = 0.90                                 │
│                                                                 │
│  ⚠️ This is EFFICACY (trial conditions)                       │
│     Must be adjusted for real-world EFFECTIVENESS              │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### Quick Reference: Who Provides What


| Data Type              | Source           | Example Value     |
| ---------------------- | ---------------- | ----------------- |
| Country                | **USER**         | "Georgia"         |
| Age range              | **USER**         | "25-64"           |
| Disease                | **USER**         | "Lung Cancer"     |
| Intervention type      | **USER**         | "Tobacco Tax"     |
| Budget                 | **USER**         | "$1.5M"           |
| Milestones             | **USER**         | "Tax published"   |
| Coverage inputs        | **USER**         | See below         |
| Incidence rate         | **SYSTEM FETCH** | 0.0008            |
| Mortality rate         | **SYSTEM FETCH** | 0.0012            |
| Disability weight      | **SYSTEM FETCH** | 0.32              |
| Population size        | **SYSTEM FETCH** | 1,800,000         |
| Life table (μH by age) | **SYSTEM FETCH** | Age-specific      |
| Effect size multiplier | **AI FINDS**     | 0.90              |


### The Key Insight

```
USER INPUT          →  Tells the system WHAT and WHERE
                       (which country, which disease, which intervention)

SYSTEM FETCHES      →  Gets the BASELINE NUMBERS
                       (how bad is the disease currently in that country)

AI FINDS            →  Gets the INTERVENTION EFFECT
                       (how much does this intervention reduce disease)

SIMULATION          →  COMBINES all three to calculate impact
```

---

## Coverage and Reach: The Critical Adjustment

Real-world interventions do not reach everyone, and real-world effectiveness differs from clinical trial results. The model accounts for this through **explicit coverage weighting**.

### Two Components of Coverage Weighting

Coverage weighting has **two distinct components** that are often conflated but must be kept separate:

```
┌─────────────────────────────────────────────────────────────────┐
│              TWO COMPONENTS OF COVERAGE WEIGHTING               │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  1. EPIDEMIOLOGICAL COVERAGE                                   │
│     The proportion of people actually exposed to/reached by    │
│     the intervention                                           │
│                                                                 │
│     Examples:                                                   │
│     • Tobacco tax: ~100% (all buyers affected)                 │
│     • CHW programme: 40% (not everyone attends clinic)         │
│     • Mass media: 70% (not everyone sees the message)          │
│                                                                 │
│  2. IMPLEMENTATION FACTOR (Efficacy → Effectiveness)           │
│     The gap between trial efficacy and real-world performance  │
│                                                                 │
│     EFFICACY = effect under ideal, controlled conditions       │
│     EFFECTIVENESS = effect under real-world conditions         │
│                                                                 │
│     Effectiveness is almost always lower than efficacy due to: │
│     • Poor adherence                                           │
│     • Comorbidities                                            │
│     • Variable implementation quality                          │
│     • Limited health literacy                                  │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### The Population-Level Effect Formula

```
┌─────────────────────────────────────────────────────────────────┐
│                                                                 │
│   POPULATION-LEVEL EFFECT = Efficacy                           │
│                             × Coverage                          │
│                             × Implementation Factor             │
│                                                                 │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│   EXAMPLE (Hypertension Treatment):                            │
│   • Trial efficacy: 25% CVD mortality reduction                │
│   • Programme coverage: 60% of target population               │
│   • Implementation factor: 0.80 (real-world adherence)         │
│                                                                 │
│   Population-level effect = 0.25 × 0.60 × 0.80 = 0.12 (12%)   │
│                                                                 │
│   This is what the model actually applies — NOT the 25%!       │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### Coverage Inputs by Intervention Type

Coverage works differently for different intervention types:

```
┌─────────────────────────────────────────────────────────────────┐
│           INTERVENTION-TYPE SPECIFIC COVERAGE LOGIC             │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  POPULATION-WIDE POLICY INTERVENTIONS                          │
│  (taxes, bans, labelling regulations)                          │
│  ─────────────────────────────────────                         │
│  Coverage = compliance/enforcement rate                         │
│  Question: What % of transactions/behaviours does policy affect?│
│  Example: Tax with 15% illicit trade → 85% coverage            │
│  Implementation factor: Usually ~1.0 (structural intervention)  │
│                                                                 │
│  HEALTH SERVICE INTERVENTIONS                                   │
│  (screening, treatment, vaccination)                            │
│  ─────────────────────────────────────                         │
│  Coverage = % of eligible population receiving service          │
│  Question: How many people actually get screened/treated?       │
│  Example: Screening programme reaches 60% of eligible           │
│  Implementation factor: 0.70-0.90 (adherence varies)           │
│                                                                 │
│  BEHAVIOUR CHANGE INTERVENTIONS                                 │
│  (mass media, mHealth, community education)                     │
│  ─────────────────────────────────────                         │
│  Coverage = % exposed to the message                            │
│  Question: How many people see/hear the intervention?           │
│  Example: Campaign reaches 70% but only 30% change behaviour   │
│  Implementation factor: 0.30-0.50 (exposure ≠ behaviour change)│
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### Coverage Age Profile

Coverage is rarely uniform across age groups. The model supports three profiles:

| Profile | Description | Example |
|---------|-------------|---------|
| **Uniform** | Same coverage across all ages | Tax policy |
| **Higher in younger** | More reach among younger adults | mHealth, smartphone campaigns |
| **Higher in older** | More reach among older adults | Clinic-based programmes |

### Coverage Over Time

Coverage typically changes as implementation matures:

| Field | Input | Notes |
|-------|-------|-------|
| Year 1 coverage | __%  | Initial roll-out |
| Year 2 coverage | __% | Scale-up |
| Year 3+ coverage | __% | Steady state |
| Constant after Year 3? | Yes/No | |

### Effectiveness Adjustment Inputs

| Field | Input | Notes |
|-------|-------|-------|
| Is effect size from trial or real-world? | Trial / Real-world | |
| If trial: effectiveness adjustment applied? | Yes / No | |
| If no: estimated effectiveness as % of efficacy | __% | e.g., 80% |
| Basis for estimate | ___ | e.g., adherence data |
| For policy: compliance/enforcement rate | __% | e.g., 85% |

### WHO-CHOICE Benchmark

Our model should be consistent with WHO-CHOICE methodology:
- WHO-CHOICE multiplies efficacy by assumed coverage (typically 50% or 80%)
- They do NOT assume 100% coverage
- Our results are comparable to WHO Best Buy benchmarks only with similar coverage assumptions
- The form must capture enough information to reconstruct coverage assumptions clearly

### Coverage Updates at Milestones

Coverage is not a fixed assumption — it is a **living input** updated at every milestone:

```
┌─────────────────────────────────────────────────────────────────┐
│              COVERAGE AS A LIVE MODEL INPUT                     │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  INITIAL PROJECTION (Month 0):                                 │
│  • Target population: 100,000                                  │
│  • Estimated coverage: 50%                                     │
│  • Projected impact: X healthy life years                      │
│                                                                 │
│  MILESTONE UPDATE (Month 12):                                  │
│  • Verified coverage: 80,000 people reached (80%)              │
│  • Model RECALCULATES impact projection upward                 │
│                                                                 │
│  OR (if underperforming):                                      │
│  • Verified coverage: 30,000 people reached (30%)              │
│  • Model RECALCULATES impact projection downward               │
│                                                                 │
│  → Every milestone becomes a LIVE MODEL UPDATE                 │
│    not just a compliance checkbox                              │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

---

## The Multi-State Life Table Simulation

The core of the impact calculation is a **multi-state life table model**. This is not a simple calculation — it simulates population health dynamics year by year, age by age.

### What is a Life Table Model?

A life table tracks how a population moves through health states over time:

```
                         ┌─────────┐
              ┌─────────►│  DEAD   │◄─────────┐
              │          └─────────┘          │
              │ μH            ▲               │ μX
              │               │ μX            │
         ┌────┴────┐     ┌────┴────┐          │
         │ HEALTHY │────►│ DISEASED│──────────┘
         └─────────┘  i  └────┬────┘
              ▲               │
              └───────────────┘
                     r (remission)

    THREE STATES:
    • Healthy (H) - No disease
    • Diseased (X) - Has the condition
    • Dead - Absorbing state

    FOUR TRANSITION RATES (HAZARDS):
    • i  = Incidence hazard (Healthy → Diseased)
    • r  = Remission hazard (Diseased → Healthy)
    • μH = Mortality hazard for healthy (Healthy → Dead)
    • μX = Mortality hazard for diseased (Diseased → Dead)
```

### The Four Hazard Rates

The simulation engine needs **four specific hazard rates** to model population movement between health states. These are NOT the same as prevalence and effect size.

```
┌─────────────────────────────────────────────────────────────────┐
│                    THE FOUR HAZARD RATES                        │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  1. INCIDENCE HAZARD (i)                                       │
│     Rate at which healthy people develop the disease per year  │
│     ⚠️ NOT the same as prevalence!                             │
│                                                                 │
│     Conversion formula: λ = −ln(1 − p) / Δt                    │
│     Where p = prevalence, Δt = time period                     │
│                                                                 │
│     Source: IHME GBD, national surveys                         │
│     The form captures prevalence; system converts to hazard    │
│                                                                 │
│  2. REMISSION HAZARD (r)                                       │
│     Rate at which diseased people recover/return to healthy    │
│                                                                 │
│     • For many NCDs (cancer, COPD): r ≈ 0 (no remission)      │
│     • For some conditions (depression): r > 0                  │
│     • Form asks: Is remission applicable? If yes, what rate?   │
│                                                                 │
│     Source: GBD, clinical literature                           │
│                                                                 │
│  3. MORTALITY HAZARD - HEALTHY (μH)                            │
│     Background death rate for people WITHOUT the disease       │
│     Varies by age (higher for older people)                    │
│                                                                 │
│     Source: Life table (UN WPP 2024, WHO GHO)                  │
│     System fetches age-specific rates for ages 0-99            │
│                                                                 │
│  4. MORTALITY HAZARD - DISEASED (μX)                           │
│     Death rate for people WITH the disease                     │
│     Always higher than background mortality                    │
│                                                                 │
│     Calculated as: μX = Relative Risk × μH                     │
│     Example: RR = 8.5 for lung cancer                          │
│              μX(age 50) = 8.5 × μH(age 50)                     │
│                                                                 │
│     Source: GBD cause-specific mortality, clinical literature  │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### How the Intervention Changes Hazard Rates

The intervention modifies one or more hazard rates:

```
┌─────────────────────────────────────────────────────────────────┐
│              HOW INTERVENTIONS AFFECT HAZARDS                   │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  TOBACCO TAX (Primary: Incidence reduction)                    │
│  • Baseline incidence hazard: i = 0.008                        │
│  • Intervention multiplier: 0.90 (10% reduction)               │
│  • New incidence hazard: i' = 0.008 × 0.90 = 0.0072           │
│                                                                 │
│  HYPERTENSION TREATMENT (Primary: Mortality reduction)         │
│  • Baseline disease mortality: μX = RR × μH                    │
│  • Intervention reduces RR from 2.5 to 2.0                     │
│  • New disease mortality: μX' = 2.0 × μH                       │
│                                                                 │
│  CANCER SCREENING (Multiple effects)                           │
│  • Reduces incidence (earlier detection)                       │
│  • Reduces disease mortality (earlier treatment)               │
│  • May improve utility (less severe disease state)             │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### Running Two Parallel Simulations

The system runs **two simulations side by side**:

```
┌─────────────────────────────────────────────────────────────────┐
│                     THE SIMULATION                              │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│   SCENARIO A: BASELINE               SCENARIO B: INTERVENTION  │
│   (No project - counterfactual)      (With project)            │
│                                                                 │
│   Uses original hazard rates:        Uses modified hazard rates│
│   • i  (original incidence)          • i' = i × multiplier    │
│   • r  (original remission)          • r' (may be modified)   │
│   • μH (background mortality)        • μH (unchanged)          │
│   • μX (disease mortality)           • μX' (may be modified)  │
│                                                                 │
│   Simulates 100 age cohorts          Simulates 100 age cohorts │
│   over 100 years                     over 100 years            │
│                                                                 │
│   Calculates total HLY               Calculates total HLY      │
│                                                                 │
│   ─────────────────────────────────────────────────────────    │
│                                                                 │
│   IMPACT = HLY(Intervention) − HLY(Baseline)                   │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

---

## Time Horizon: How Health Impact Accrues Over Time

Health impact does not appear instantly. When someone stops smoking today, they do not immediately become as healthy as a non-smoker. The model captures this through careful time horizon modeling.

### The 100-Year Projection Horizon

```
┌─────────────────────────────────────────────────────────────────┐
│                   WHY 100 YEARS?                                │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  A 25-year-old in 2027 who reduces smoking due to a tax will   │
│  experience health benefits across their entire remaining life │
│  — potentially 50-60 more years.                               │
│                                                                 │
│  Without a long horizon, a large fraction of the true health   │
│  gain is simply invisible.                                     │
│                                                                 │
│  Standard:     100 years (captures full lifetime effects)      │
│  Sensitivity:  50, 20, 10 years (for comparison)               │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### Cohort Aging Through Time

The model simulates **100 annual age cohorts simultaneously**:

```
┌─────────────────────────────────────────────────────────────────┐
│                   COHORT AGING                                  │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  The model tracks the same people as they age:                 │
│                                                                 │
│  Year 2027: Person is 35 years old                             │
│  Year 2028: Same person is now 36                              │
│  Year 2029: Same person is now 37                              │
│  ...                                                            │
│  Year 2062: Same person is now 70                              │
│                                                                 │
│  Their elevated lung cancer risk from years of smoking does    │
│  NOT disappear when the tax passes — it declines gradually     │
│  as the incidence hazard adjusts over time.                    │
│                                                                 │
│  The model captures this because it tracks the same cohort     │
│  year by year across its entire remaining lifetime.            │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### Gradual Hazard Adjustment (Ramp-Up)

The incidence hazard does NOT change instantly — it follows a **ramp-up schedule**:

```
┌─────────────────────────────────────────────────────────────────┐
│              GRADUAL HAZARD ADJUSTMENT                          │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  TOBACCO TAX EXAMPLE:                                          │
│                                                                 │
│  • Cardiovascular risk: Declines relatively quickly            │
│    (within 2-3 years after smoking reduction)                  │
│                                                                 │
│  • Lung cancer risk: Takes much longer                         │
│    (often 10+ years before meaningful reduction)               │
│                                                                 │
│  The model applies DIFFERENT multipliers to different          │
│  disease pathways, OR uses a time-varying multiplier:          │
│                                                                 │
│  Year 1: Effect multiplier = 1.00 (no change yet)              │
│  Year 2: Effect multiplier = 0.97 (3% of full effect)          │
│  Year 3: Effect multiplier = 0.94 (6% of full effect)          │
│  ...                                                            │
│  Year 10: Effect multiplier = 0.90 (full 10% effect)           │
│                                                                 │
│  This ramp-up schedule is disease-specific and evidence-based  │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### New Birth Cohorts Enter Continuously

```
┌─────────────────────────────────────────────────────────────────┐
│              BIRTH COHORT REPLACEMENT                           │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  In addition to tracking existing cohorts, the model adds      │
│  REPLACEMENT BIRTHS at age 0 each year.                        │
│                                                                 │
│  These new cohorts enter a world where:                        │
│  • The tobacco tax is already in place                         │
│  • They face LOWER lifetime incidence hazards from birth       │
│  • They never developed the smoking habit in the first place   │
│                                                                 │
│  This is the COMPOUNDING EFFECT:                               │
│  Each new generation benefits from the changed environment     │
│                                                                 │
│  This is a major driver of the large HLY estimates over the    │
│  100-year horizon — it's not just existing smokers quitting,  │
│  it's future generations never starting.                       │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### Time Horizon Summary

| Component | What It Captures | Example |
|-----------|-----------------|---------|
| **100-year horizon** | Full lifetime effects | Benefits accruing until 2127 |
| **Cohort aging** | Same people tracked over time | 35-year-old in 2027 → 70-year-old in 2062 |
| **Gradual ramp-up** | Effect builds over time | CVD risk drops faster than cancer risk |
| **Birth cohorts** | New generations benefit | Children born in 2030 never start smoking |
| **Discounting (optional)** | Time-value of health | 3% or 5% discount rate for sensitivity |

---

## Step-by-Step Breakdown

### STEP 1: Fill the Project Form

The user (project manager) fills out a form with these details:


| Section          | What They Enter                  | Example                                                     |
| ---------------- | -------------------------------- | ----------------------------------------------------------- |
| **Country**      | Where the project happens        | Georgia                                                     |
| **Population**   | Who is affected                  | Adults 25-64 years (~1.8M people)                           |
| **Disease**      | What health problem              | Tobacco-related diseases (lung cancer, COPD, heart disease) |
| **Intervention** | What the project does            | Raise tobacco tax to 75% of retail price                    |
| **Timeline**     | When it happens                  | 2026-2030 (5 years)                                         |
| **Budget**       | How much it costs                | $1.5 million                                                |
| **Milestones**   | Key checkpoints                  | "Tax law passed and published"                              |
| **Coverage**     | Target pop, coverage %, effectiveness adj | 450K target, 50% coverage, 0.75 effectiveness     |


---

### STEP 2: System Fetches Baseline Data

Once the form is submitted, the system automatically retrieves health data for that country and disease:

```
┌─────────────────────────────────────────────────────────────────┐
│                    WHAT THE SYSTEM FETCHES                      │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  "Georgia" + "Tobacco diseases" + "Ages 25-64"                 │
│                          ↓                                      │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │ HAZARD RATE DATA:                                       │   │
│  │ • Incidence rate (converted to hazard i)                │   │
│  │ • Remission rate r (if applicable, else 0)              │   │
│  │ • Background mortality μH by age (from life table)      │   │
│  │ • Disease mortality relative risk (to calculate μX)     │   │
│  │                                                         │   │
│  │ OTHER DATA:                                             │   │
│  │ • Disability weight (quality of life reduction)         │   │
│  │ • Population size by age                                │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                 │
│  Data sources: IHME GBD, UN WPP Life Tables, WHO GHO           │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

---

### STEP 3: AI Finds the Intervention Effect

The AI searches research literature to find: **"How effective is a tobacco tax at reducing disease?"**

```
┌─────────────────────────────────────────────────────────────────┐
│                      AI EVIDENCE SEARCH                         │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  Question: "What is the effect of tobacco taxation on          │
│             smoking prevalence and disease incidence?"          │
│                                                                 │
│  AI searches → WHO reports, Cochrane reviews, published        │
│                studies, MPOWER evidence summaries               │
│                                                                 │
│  Finding: "A 40% price increase leads to ~10% reduction        │
│            in smoking, which reduces disease incidence          │
│            by approximately 10%"                                │
│                                                                 │
│  Result: Trial Efficacy Multiplier = 0.90                      │
│          (meaning: 10% fewer people will get sick)             │
│                                                                 │
│  ⚠️ This is TRIAL efficacy - still needs adjustment for       │
│     real-world coverage and effectiveness!                     │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

---

### STEP 4: Run the Life Table Simulation

The system now has everything it needs. It applies the coverage and effectiveness adjustments, then runs two simulations side by side:

```
┌─────────────────────────────────────────────────────────────────┐
│                APPLYING COVERAGE ADJUSTMENTS                    │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  Trial efficacy:           0.90 (10% reduction)                │
│  Coverage rate:            0.50 (50% of target reached)        │
│  Implementation factor:    0.75 (75% of trial effect)          │
│                                                                 │
│  Adjusted effect = 0.10 × 0.50 × 0.75 = 0.0375                 │
│  Adjusted multiplier = 1 - 0.0375 = 0.9625                     │
│                        (3.75% actual reduction)                │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│                     THE SIMULATION                              │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│   BASELINE SCENARIO              INTERVENTION SCENARIO          │
│   (No intervention)              (With intervention)            │
│                                                                 │
│   100 age cohorts (0-99)         100 age cohorts (0-99)        │
│   100 year horizon               100 year horizon               │
│                                                                 │
│   Original hazards:              Adjusted hazards:              │
│   • i = 0.008                    • i' = 0.008 × adjusted mult │
│   • r = 0                        • r = 0                       │
│   • μH = life table              • μH = life table             │
│   • μX = RR × μH                 • μX = RR × μH                │
│                                                                 │
│   Ramp-up:                       Ramp-up:                       │
│   N/A                            Year 1: 0% effect             │
│                                  Year 2: 50% effect            │
│                                  Year 3+: 100% effect          │
│                                                                 │
│   Birth cohorts:                 Birth cohorts:                 │
│   Enter with baseline risk       Enter with reduced risk        │
│                                                                 │
│   ─────────────────────────────────────────────────────────    │
│                                                                 │
│   Total HLY(Baseline)            Total HLY(Intervention)       │
│                                                                 │
│   IMPACT = HLY(Intervention) − HLY(Baseline)                   │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

The simulation tracks people moving through health states:

```
                    ┌─────────┐
         ┌─────────►│  DEAD   │
         │          └─────────┘
         │               ▲
         │               │
    ┌────┴────┐     ┌────┴────┐
    │ HEALTHY │────►│ DISEASED│
    └─────────┘     └─────────┘

    The intervention REDUCES the arrow from Healthy to Diseased
    (fewer people get sick = more healthy life years)
```

---

### STEP 5: Generate the Impact Report

The final output shows the value created:

```
┌─────────────────────────────────────────────────────────────────┐
│                     IMPACT REPORT                               │
│                     Georgia Tobacco Tax Project                 │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│   MODEL PARAMETERS USED:                                       │
│   • Target population: 450,000 adult smokers                   │
│   • Coverage rate: 50% (225,000 reached)                       │
│   • Implementation factor: 75%                                 │
│   • Adjusted effect: 3.75% incidence reduction                 │
│   • Time horizon: 100 years                                    │
│   • Ramp-up: Full effect from Year 2                          │
│                                                                 │
│   RESULTS (PROSPECTIVE IMPACT):                                │
│   Healthy Life Years Gained:         12,000 - 18,000 HLY       │
│                                                                 │
│   Value per Healthy Life Year:       $85,000 (VSLY)            │
│                                                                 │
│   Total Dollar Value of Impact:      $1.0 - 1.5 Billion        │
│                                                                 │
│   Project Cost:                      $1.5 Million              │
│                                                                 │
│   Cost per Healthy Life Year:        $83 - $125                │
│                                                                 │
│   ─────────────────────────────────────────────────────────    │
│                                                                 │
│   Verdict: HIGHLY COST-EFFECTIVE                               │
│   (WHO considers <$100/DALY as excellent value)                │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

---

## How Milestones Work: Live Model Updates

Milestones are not just compliance checkboxes — they are **live model update triggers** that move from prospective to validated impact.

### Dual Purpose of Milestones

```
┌─────────────────────────────────────────────────────────────────┐
│                    MILESTONE DUAL PURPOSE                       │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  PURPOSE 1: UNLOCK DISBURSEMENTS                               │
│  When milestone verified → Next funding tranche released       │
│                                                                 │
│  PURPOSE 2: ACTIVATE/UPDATE MODEL PARAMETERS                   │
│  When milestone verified → Model recalculates impact           │
│  (moves from prospective toward validated impact)              │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### Enhanced Milestone Tracking Table

At each milestone, the implementer reports actual reach data. The model uses this to recalculate:

| ID | Milestone | Target Date | People Targeted | People Reached | Observed Adherence | Updated Coverage | Revised HLY |
|----|-----------|-------------|-----------------|----------------|-------------------|------------------|-------------|
| M-01 | Tax law gazetted | M12 | 450,000 | — | — | 50% (est) | 15,000 |
| M-02 | Quit line 50K users | M18 | 450,000 | 65,000 | 72% | 65% | 19,500 |
| M-03 | Survey: 3pp reduction | M30 | 450,000 | 80,000 | 78% | 80% | 24,000 |

### What Milestones Capture

At each milestone, the implementer should report **three numbers**:
1. **How many people were targeted** (the denominator)
2. **How many were actually reached** (the numerator for coverage)
3. **What observed effectiveness looks like** (adherence, compliance data)

### Milestone-Linked Impact Updates

```
┌─────────────────────────────────────────────────────────────────┐
│                MILESTONE AS MODEL UPDATE                        │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  MILESTONE M-01: "Tax law published in official gazette"       │
│  ├─ Target Date: Month 12                                      │
│  ├─ Verification: Official Gazette publication                 │
│  ├─ Disbursement: Releases Tranche 2 ($400K)                  │
│  └─ MODEL UPDATE:                                              │
│       • Effect multiplier 0.90 ACTIVATES from Year 2           │
│       • Simulation recalculates from this point forward        │
│                                                                 │
│  MILESTONE M-02: "50,000 quit line users registered"           │
│  ├─ Target Date: Month 18                                      │
│  ├─ Verification: User database audit                          │
│  ├─ People Targeted: 450,000                                   │
│  ├─ People Reached: 65,000                                     │
│  ├─ Observed Adherence: 72%                                    │
│  ├─ Disbursement: Releases Tranche 3 ($300K)                  │
│  └─ MODEL UPDATE:                                              │
│       • Coverage updated: 50% → 65%                            │
│       • Effectiveness validated: 72% adherence                 │
│       • Impact projection recalculated UPWARD                  │
│                                                                 │
│  MILESTONE M-03: "Survey confirms 3pp prevalence reduction"    │
│  ├─ Target Date: Month 30                                      │
│  ├─ Verification: WHO STEPs survey                             │
│  ├─ People Targeted: 450,000                                   │
│  ├─ People Reached: 80,000                                     │
│  ├─ Observed Adherence: 78%                                    │
│  ├─ Disbursement: Releases Tranche 4 ($200K)                  │
│  └─ MODEL UPDATE:                                              │
│       • Coverage updated: 65% → 80%                            │
│       • Real-world effectiveness VALIDATED                     │
│       • Effect size may be adjusted based on actual data       │
│       • Moving toward VALIDATED IMPACT                         │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### The Three Model Recalculation Scenarios

```
┌─────────────────────────────────────────────────────────────────┐
│           THREE SCENARIOS WHEN MILESTONE IS VERIFIED            │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  SCENARIO A: UNDERPERFORMANCE                                  │
│  Actual reach: 30,000 (planned: 50,000)                        │
│  → Model revises impact estimate DOWNWARD                      │
│  → Flags underperformance risk                                 │
│  → Oracle prompts for explanation and corrective action        │
│                                                                 │
│  SCENARIO B: OVERPERFORMANCE                                   │
│  Actual reach: 80,000 (planned: 50,000)                        │
│  → Model revises impact estimate UPWARD                        │
│  → Good news signal for funders                                │
│  → Basis for arguing additional funding to scale               │
│                                                                 │
│  SCENARIO C: ON TRACK                                          │
│  Actual reach: 52,000 (planned: 50,000)                        │
│  → Model confirms original projection is holding               │
│  → Next disbursement proceeds with confidence                  │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### Milestone Parameters Summary

| Milestone | Triggers | Model Parameter Updated | Update Type |
|-----------|----------|------------------------|-------------|
| M-01: Law enacted | Tranche 2 | Effect multiplier | Activates (0.90) |
| M-02: Coverage verified | Tranche 3 | Coverage rate | Updates (50%→65%) |
| M-03: Outcome confirmed | Tranche 4 | Real-world effectiveness | Validates/adjusts |
| M-04: Final evaluation | Final payment | All parameters | Final reconciliation |

---

---

# EXAMPLE 1: Georgia Tobacco Tax

## Project Summary


| Field              | Value                                                       |
| ------------------ | ----------------------------------------------------------- |
| **Project ID**     | H4L-GEO-001                                                 |
| **Country**        | Georgia                                                     |
| **Intervention**   | Raise tobacco excise tax to 75% of retail price             |
| **Population**     | Adults 25-64 (~1.8 million people)                          |
| **Budget**         | $1.5 million                                                |
| **Disease Target** | Tobacco-related diseases (lung cancer, COPD, heart disease) |


## Coverage and Reach Inputs


| Input | Value | Rationale |
|-------|-------|-----------|
| **Target Population** | 450,000 adult smokers | Subset of 1.8M adults who currently smoke |
| **Intervention Type** | Population-wide policy | Tax affects all purchases |
| **Initial Coverage Estimate** | 85% | Tax applies to 85% of cigarettes (15% illicit trade) |
| **Implementation Factor** | 0.90 | Policy interventions typically achieve ~90% of effect |
| **Coverage Age Profile** | Uniform | Tax affects all age groups equally |
| **Coverage Year 1** | 70% | Initial enforcement |
| **Coverage Year 2** | 85% | Full enforcement |
| **Coverage Year 3+** | 85% | Steady state |


## Hazard Rate Parameters


| Hazard | Symbol | Value | Source |
|--------|--------|-------|--------|
| **Incidence (baseline)** | i | 0.008 | IHME GBD - tobacco-attributable disease |
| **Remission** | r | 0 | NCDs - no spontaneous remission |
| **Mortality - healthy** | μH | Life table by age | UN WPP 2024 Georgia |
| **Mortality - diseased** | μX | 8.5 × μH | GBD relative risk for tobacco diseases |


## The Logic Chain

```
INPUT                 ACTIVITY               OUTPUT                OUTCOME               IMPACT
─────                 ────────               ──────                ───────               ──────
$1.5M grant     ──►   Draft tax law    ──►   Tax enacted     ──►   10% fewer     ──►   12,000-18,000
WHO support           Train officials        Price up 40%          smokers              Healthy Life
Ministry engaged      Anti-smuggling         Quit line live        Less disease         Years Gained

                                                                                        Worth $1-1.5B
```

## What the System Calculates


| Parameter            | Value     | Meaning                                                    |
| -------------------- | --------- | ---------------------------------------------------------- |
| Trial Efficacy Multiplier | 0.90 | Literature shows 10% incidence reduction from tax         |
| Coverage Rate        | 0.85      | 85% of cigarette market affected (15% illicit)            |
| Implementation Factor | 0.90     | Policy achieves 90% of trial effect                       |
| **Population Effect** | 7.65%   | 10% × 85% × 90% = 7.65% actual reduction                 |
| Disease Utility      | 0.68      | A year with tobacco disease is worth 68% of a healthy year |
| Effect Starts        | Year 2    | After tax law is officially published                      |
| Effect Duration      | Permanent | As long as tax stays in place                              |


## Time Horizon Modeling


| Component | Georgia Tobacco Example |
|-----------|------------------------|
| **Projection horizon** | 100 years (to 2127) |
| **Cohort aging** | 25-year-old in 2027 tracked to age 70 in 2052 |
| **Ramp-up** | CVD risk drops in 2-3 years; cancer risk takes 10+ years |
| **Birth cohorts** | Children born 2027+ face lower lifetime risk |


## Milestone Tracking Table

| ID | Milestone | Target | People Targeted | People Reached | Adherence | Coverage | Revised HLY |
|----|-----------|--------|-----------------|----------------|-----------|----------|-------------|
| M-01 | Tax law gazetted | M12 | 450,000 | — | — | 85% (est) | 15,000 |
| M-02 | Quit line 50K users | M18 | 450,000 | TBD | TBD | TBD | TBD |
| M-03 | Survey: 3pp reduction | M30 | 450,000 | TBD | TBD | TBD | TBD |


## Milestone Triggers

```
┌─────────────────────────────────────────────────────────────────┐
│  MILESTONE M-01                                                 │
│  Description: "Excise tax regulation published in gazette"      │
│  Target: Month 12                                               │
│  Verification: Official Gazette + price survey                  │
│  ───────────────────────────────────────────────────────────── │
│  WHEN VERIFIED:                                                 │
│  • Disbursement: Tranche 2 released ($400K)                    │
│  • Model Update: Incidence multiplier 0.90 ACTIVATES           │
│  • Impact calculation begins from Year 2                       │
└─────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│  MILESTONE M-02                                                 │
│  Description: "Quit line reaches 50,000 users"                 │
│  Target: Month 18                                               │
│  Verification: User registration audit                          │
│  ───────────────────────────────────────────────────────────── │
│  WHEN VERIFIED:                                                 │
│  • Report: People targeted, reached, adherence observed        │
│  • Disbursement: Tranche 3 released ($300K)                    │
│  • Model Update: Coverage rate updated based on actual reach   │
│  • Impact projection recalculated                              │
└─────────────────────────────────────────────────────────────────┘
```

## Final Output


| Metric                     | Value                 |
| -------------------------- | --------------------- |
| Healthy Life Years Gained  | 12,000 - 18,000       |
| Dollar Value of Impact     | $1.0 - 1.5 Billion    |
| Cost per Healthy Life Year | $83 - $125            |
| Verdict                    | Highly cost-effective |


---

---

# EXAMPLE 2: Kenya Salt Reduction

## Project Summary


| Field              | Value                                                       |
| ------------------ | ----------------------------------------------------------- |
| **Project ID**     | H4L-KEN-002                                                 |
| **Country**        | Kenya                                                       |
| **Intervention**   | Mandatory sodium limits in processed food + warning labels  |
| **Population**     | Adults 30-79 (~12 million people)                           |
| **Budget**         | $2.1 million                                                |
| **Disease Target** | Hypertension, cardiovascular disease (stroke, heart attack) |


## Coverage and Reach Inputs


| Input | Value | Rationale |
|-------|-------|-----------|
| **Target Population** | 3.6 million hypertensive adults | 30% of 12M adults have hypertension |
| **Intervention Type** | Population-wide policy | Regulation affects food supply |
| **Initial Coverage Estimate** | 60% | % of food supply affected by regulation |
| **Implementation Factor** | 0.70 | Reformulation takes time, compliance varies |
| **Coverage Age Profile** | Uniform | Food supply affects all ages |
| **Coverage Year 1** | 20% | Early adopters only |
| **Coverage Year 2** | 50% | Scale-up |
| **Coverage Year 3+** | 80% | Full compliance |


## Hazard Rate Parameters


| Hazard | Symbol | Value | Source |
|--------|--------|-------|--------|
| **Incidence (baseline)** | i | 0.012 | IHME GBD - CVD incidence in Kenya |
| **Remission** | r | 0.02 | Some hypertension reverses with intervention |
| **Mortality - healthy** | μH | Life table by age | UN WPP 2024 Kenya |
| **Mortality - diseased** | μX | 2.5 × μH | GBD relative risk for CVD |


## The Logic Chain

```
INPUT                 ACTIVITY               OUTPUT                OUTCOME               IMPACT
─────                 ────────               ──────                ───────               ──────
$2.1M grant     ──►   Draft food       ──►   Sodium limits   ──►   Blood pressure  ──►  25,000-40,000
WHO SHAKE             regulations           enacted                drops 2 mmHg         Healthy Life
support               Warning labels        80% products           8% less heart        Years Gained
                      Consumer campaign     compliant              disease
                                                                                        Worth $2.1-3.4B
```

## What the System Calculates


| Parameter            | Value     | Meaning                                        |
| -------------------- | --------- | ---------------------------------------------- |
| Trial Efficacy - Incidence | 0.92 | 8% fewer people get heart disease              |
| Trial Efficacy - Mortality | 0.94 | 6% fewer deaths among those with disease       |
| Coverage Rate        | 0.60      | 60% of food supply affected                    |
| Implementation Factor | 0.70     | 70% of trial effect in real conditions         |
| **Population Effect - Incidence** | 3.36% | 8% × 60% × 70% = 3.36% reduction |
| **Population Effect - Mortality** | 2.52% | 6% × 60% × 70% = 2.52% reduction |
| Disease Utility      | 0.74      | A year with CVD is worth 74% of a healthy year |
| Effect Starts        | Year 3    | After food companies have reformulated         |
| Ramp-up              | Years 1-3 | Gradual effect as compliance increases         |


## How This Differs from Tobacco Example

```
┌─────────────────────────────────────────────────────────────────┐
│                    KEY DIFFERENCES                              │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  1. GRADUAL RAMP-UP                                            │
│     Tobacco Tax: Year 2 = FULL effect (law = immediate)        │
│     Salt Reduction: Year 1=20%, Year 2=50%, Year 3=80%         │
│                                                                 │
│  2. MULTIPLE HAZARD RATES MODIFIED                             │
│     Tobacco Tax: Primarily incidence only                      │
│     Salt Reduction: BOTH incidence AND mortality               │
│                                                                 │
│  3. REMISSION RATE                                             │
│     Tobacco Tax: r = 0 (NCDs don't remit)                      │
│     Salt Reduction: r = 0.02 (some hypertension reverses)      │
│                                                                 │
│  4. COVERAGE DYNAMICS                                          │
│     Tobacco Tax: Immediate but limited by illicit trade        │
│     Salt Reduction: Gradual as food industry reformulates      │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

## Milestone Tracking Table

| ID | Milestone | Target | People Targeted | People Reached | Compliance | Coverage | Revised HLY |
|----|-----------|--------|-----------------|----------------|------------|----------|-------------|
| M-01 | Regulations gazetted | M12 | 3.6M | — | — | 20% (est) | 8,000 |
| M-02 | 80%+ compliance | M30 | 3.6M | TBD | TBD | TBD | TBD |


## Milestone Triggers

```
┌─────────────────────────────────────────────────────────────────┐
│  MILESTONE M-01                                                 │
│  Description: "Food safety regulations gazetted"               │
│  Target: Month 12                                               │
│  Verification: Official Gazette publication                     │
│  ───────────────────────────────────────────────────────────── │
│  WHEN VERIFIED:                                                 │
│  • Disbursement: Tranche 2 released                            │
│  • Model Update: Ramp-up schedule begins (Year 1 = 20%)        │
└─────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│  MILESTONE M-02                                                 │
│  Description: "80%+ product compliance confirmed"              │
│  Target: Month 30                                               │
│  Verification: Food composition database audit                  │
│  ───────────────────────────────────────────────────────────── │
│  WHEN VERIFIED:                                                 │
│  • Report: % products compliant, observed sodium reduction     │
│  • Disbursement: Tranche 3 released                            │
│  • Model Update: Full effect multipliers ACTIVATE              │
│  • Coverage updated based on actual compliance rate            │
└─────────────────────────────────────────────────────────────────┘
```

## Indicator Observations (Data Fed Into Model)


| Indicator | What It Measures               | Source                    |
| --------- | ------------------------------ | ------------------------- |
| OBS-KEN-1 | Blood pressure levels          | WHO STEPs survey          |
| OBS-KEN-2 | % products with reduced salt   | Food composition database |
| OBS-KEN-3 | Stroke/heart attack admissions | Hospital records          |


## Final Output


| Metric                     | Value                 |
| -------------------------- | --------------------- |
| Healthy Life Years Gained  | 25,000 - 40,000       |
| Dollar Value of Impact     | $2.1 - 3.4 Billion    |
| Cost per Healthy Life Year | $52 - $84             |
| Verdict                    | Highly cost-effective |


---

---

# Summary: What We're Building

## The Core System Flow

```
┌────────────────────────────────────────────────────────────────────────┐
│                                                                        │
│   1. PROJECT FORM          User enters project details                 │
│         ↓                  + coverage inputs (target, %, effectiveness)│
│                                                                        │
│   2. BASELINE DATA         System fetches 4 hazard rates               │
│         ↓                  (i, r, μH, μX) + life table                 │
│                                                                        │
│   3. AI EVIDENCE           AI finds trial efficacy                     │
│         ↓                  (literature-based effect sizes)             │
│                                                                        │
│   4. SIMULATION            Multi-state life table model                │
│         ↓                  100 cohorts × 100 years                     │
│                            Baseline vs Intervention scenarios          │
│                                                                        │
│   5. IMPACT REPORT         PROSPECTIVE IMPACT: HLY + dollar value     │
│         ↓                  With full parameter transparency            │
│                                                                        │
│   6. MILESTONE TRACKING    Live model updates when verified            │
│                            Moving toward VALIDATED IMPACT              │
│                                                                        │
└────────────────────────────────────────────────────────────────────────┘
```

## Key Concepts


| Concept                                   | Simple Explanation                                                                                                |
| ----------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| **HLY (Healthy Life Years)**              | Years of life at full health. If someone lives 10 years with a disease that reduces quality by 30%, that's 7 HLY. |
| **Prospective Impact**                    | Forward-looking estimate based on project details, system data, and AI evidence |
| **Validated Impact**                      | Retrospective calculation based on verified milestones and actual observations |
| **Multi-State Life Table**                | Simulation tracking population through Healthy → Diseased → Dead states over time |
| **Four Hazard Rates**                     | i (incidence), r (remission), μH (healthy mortality), μX (diseased mortality) |
| **Coverage Weighting**                    | Epidemiological coverage × Implementation factor |
| **Efficacy vs Effectiveness**             | Trial conditions vs real-world performance |
| **Incidence Multiplier**                  | How much the intervention reduces new disease cases. 0.90 = 10% reduction.                                        |
| **VSLY (Value of Statistical Life Year)** | Dollar value placed on one year of healthy life. Used to convert HLY to dollars.                                  |
| **Milestone Trigger**                     | A verified checkpoint that activates effect AND updates coverage in the model.                                    |
| **Baseline vs Intervention**              | Two parallel simulations compared: what happens without the project vs. with the project.                         |
| **100-Year Horizon**                      | Captures full lifetime effects including birth cohort benefits |
| **Cohort Aging**                          | Same people tracked year by year as they age |
| **Ramp-Up**                               | Gradual phase-in of intervention effect over time |


## Parameter Summary Table


| Parameter | What It Is | Source | User Provides? |
|-----------|------------|--------|----------------|
| Target Population | Specific group to reach | Form | Yes |
| Coverage Rate | % of target reached | Form + Milestone updates | Yes |
| Implementation Factor | Efficacy-to-effectiveness gap | Form | Yes |
| Coverage Age Profile | How coverage varies by age | Form | Yes |
| Incidence Hazard (i) | Rate healthy → diseased | GBD (converted from prevalence) | No (system) |
| Remission Hazard (r) | Rate diseased → healthy | GBD / literature | Partial |
| Mortality - Healthy (μH) | Background death rate by age | Life table (UN WPP) | No (system) |
| Mortality - Diseased (μX) | RR × μH | GBD relative risk | Partial |
| Trial Efficacy | Literature effect size | AI search | No (AI) |
| Disability Weight | Quality reduction | GBD | No (system) |
| VSLY | Dollar value per HLY | OIA / World Bank | No (system) |


## What Makes This Different

1. **Prospective vs Validated Impact** — Clear distinction between forward-looking estimates and verified outcomes
2. **Coverage is explicit** — Not hidden in assumptions, but a live input updated at milestones
3. **Efficacy vs Effectiveness** — Separate tracking of trial results and real-world performance
4. **Implementation factor** — Explicit adjustment for the efficacy-to-effectiveness gap
5. **Four hazard rates** — Proper epidemiological modeling, not simplified calculations
6. **100-year horizon** — Captures full lifetime and intergenerational effects
7. **Cohort aging** — Tracks same people over time, not just snapshots
8. **Milestones as model updates** — Every verification recalculates projections
9. **Full transparency** — All parameters visible and auditable

---

---

# Glossary of Terms

## Intervention Descriptors

| Term | Definition | Example |
|------|------------|---------|
| **Efficacy** | The effect of an intervention under ideal, controlled conditions | Randomized controlled trial shows 25% mortality reduction |
| **Effectiveness** | The effect of an intervention under real-world conditions | Actual programme achieves 18% mortality reduction |
| **Implementation Factor** | The ratio of effectiveness to efficacy (scale-up discount) | 18% ÷ 25% = 0.72 |

## Population Descriptors

| Term | Definition | Example |
|------|------------|---------|
| **Target Population** | The group for whom the intervention is intended and who would benefit if they received it | All current smokers in Georgia (450,000) |
| **Eligible Population** | The subset of target population that meets criteria to receive the intervention | Smokers enrolled in health programme (300,000) |
| **Reached Population** | The subset of eligible population actually contacted or exposed to the intervention | Smokers invited to participate (240,000) |
| **Treated Population** | The subset of reached population that actually receives or uses the intervention | Smokers who attend cessation sessions (180,000) |
| **Coverage** | The proportion of a defined population reached or treated | Reach coverage = 240,000 ÷ 300,000 = 80% |

## Project Descriptors

| Term | Definition | Example |
|------|------------|---------|
| **Inputs** | The resources invested in the project (what you use) | Funding, staff, land, equipment |
| **Activities** | The actions or interventions carried out using inputs (what you do) | Building parks, delivering training, passing laws |
| **Outputs** | The direct, immediate products or deliverables (what you produce) | Number of parks built, people trained |
| **Outcomes** | The changes in behaviour/conditions resulting from outputs (what changes) | Increased physical activity, reduced smoking |
| **Impact** | The long-term, broader effects of outcomes | Longer, healthier lives (HLY) |
| **Primary Impact** | The intended, mission-defining change | Health improvement measured in HLY |
| **Secondary Impact** | Additional spillover benefits | Income gains, leisure time, social ties |
| **Systemic Impact** | Structural or institutional changes | Policy changes, social norms, ecosystems |

## Measurement Descriptors

| Term | Definition | Example |
|------|------------|---------|
| **Indicator** | A specific, observable, measurable variable used to track progress | % increase in physical activity, life expectancy |
| **Milestone** | A defined checkpoint or target value for an indicator at a given point in time | 3 parks completed by Year 1; 10% activity increase by Year 2 |
| **Verification Document** | Evidence that a milestone has been achieved | Official Gazette publication, audit report, survey data |
| **Disbursement Trigger** | A milestone that, when verified, releases funding | Payment upon completion of assets |

## Model-Specific Terms

| Term | Definition | Example |
|------|------------|---------|
| **HLY (Healthy Life Years)** | Years of life at full health, adjusted for quality | 10 years at 70% quality = 7 HLY |
| **Incidence Hazard (i)** | Rate at which healthy people develop disease per year | 0.008 = 8 per 1,000 per year |
| **Remission Hazard (r)** | Rate at which diseased people recover per year | 0.02 = 2% recover per year |
| **Background Mortality (μH)** | Death rate for healthy people, by age | From life table |
| **Disease Mortality (μX)** | Death rate for diseased people | Relative Risk × μH |
| **Disability Weight** | Quality reduction due to disease (0-1 scale) | 0.32 = 32% quality reduction |
| **Utility Weight** | Quality of life in diseased state (1 - disability weight) | 1 - 0.32 = 0.68 |
| **VSLY** | Value of Statistical Life Year (dollar value per HLY) | $85,000 |
| **Prospective Impact** | Forward-looking estimate calculated before/during project | Based on literature + estimates |
| **Validated Impact** | Retrospective calculation based on verified milestones | Based on actual observations |
