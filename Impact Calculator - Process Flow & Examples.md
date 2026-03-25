# AI Impact Calculator - Process Flow

**Purpose:** This document outlines the step-by-step process from project submission to impact calculation. Use this to verify we're aligned on what the system does.

---

## What This System Does (In Simple Terms)

The system answers one question: **"How much good did this health project do?"**

It takes a funded project, simulates two futures (with and without the project), and calculates the difference in healthy life years gained. Then it converts those healthy years into a dollar value.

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
   project        baseline       effective the   the math        with HLY and
   details        health data    intervention    simulation      dollar value
                  for country    is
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
| **Expected Coverage**    | 1.8 million adults              | Who will be reached                      |


### 2. SYSTEM FETCHES (Automatic - From Global Databases)

These are **baseline health statistics** that exist in global databases. The system fetches them automatically based on the user's input (country + disease + age):


| Data                    | What It Is                                      | Source Database               |
| ----------------------- | ----------------------------------------------- | ----------------------------- |
| **Incidence Rate**      | How many people get this disease per year       | IHME Global Burden of Disease |
| **Background Mortality**| General death rate by age in this country       | UN World Population Prospects |
| **Disease Mortality**   | Death rate for people WITH this disease         | IHME GBD                      |
| **Disability Weight**   | How much the disease reduces quality of life    | IHME GBD                      |
| **Population Size**     | Number of people in target age group            | UN Population Data            |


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
│                                                                 │
│  From UN Population Data:                                      │
│    • Background mortality: 0.0012 (general death rate age 25) │
│    • Population: 1,800,000 adults in age band                 │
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
| Incidence rate         | **SYSTEM FETCH** | 0.0008            |
| Mortality rate         | **SYSTEM FETCH** | 0.0012            |
| Disability weight      | **SYSTEM FETCH** | 0.32              |
| Population size        | **SYSTEM FETCH** | 1,800,000         |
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

## Step-by-Step Breakdown

### STEP 1: Fill the Project Form

The user (project manager) fills out a form with these details:


| Section          | What They Enter           | Example                                                     |
| ---------------- | ------------------------- | ----------------------------------------------------------- |
| **Country**      | Where the project happens | Georgia                                                     |
| **Population**   | Who is affected           | Adults 25-64 years (~1.8M people)                           |
| **Disease**      | What health problem       | Tobacco-related diseases (lung cancer, COPD, heart disease) |
| **Intervention** | What the project does     | Raise tobacco tax to 75% of retail price                    |
| **Timeline**     | When it happens           | 2026-2030 (5 years)                                         |
| **Budget**       | How much it costs         | $1.5 million                                                |
| **Milestones**   | Key checkpoints           | "Tax law passed and published"                              |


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
│  │ • How many people get sick each year? (Incidence)       │   │
│  │ • How many people die from this disease? (Mortality)    │   │
│  │ • How much does this disease reduce quality of life?    │   │
│  │ • What's the background death rate in Georgia?          │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                 │
│  Data sources: WHO, UN Population Data, Global Burden of       │
│                Disease (GBD) database                          │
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
│  Result: Incidence Multiplier = 0.90                           │
│          (meaning: 10% fewer people will get sick)             │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

---

### STEP 4: Run the Simulation

The system now has everything it needs. It runs two simulations side by side:

```
┌─────────────────────────────────────────────────────────────────┐
│                     THE SIMULATION                              │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│   SCENARIO A: No Project             SCENARIO B: With Project  │
│   (What would happen anyway)         (What happens if we act)  │
│                                                                 │
│   Year 2026: 100,000 get sick        Year 2026: 100,000 sick   │
│   Year 2027: 102,000 get sick        Year 2027: 91,800 sick    │
│   Year 2028: 104,000 get sick        Year 2028: 93,600 sick    │
│   ...                                ...                        │
│                                                                 │
│   Total sick over 15 years:          Total sick over 15 years: │
│   1,800,000 person-years             1,620,000 person-years    │
│                                                                 │
│              ─────────────────────────────────────              │
│                                                                 │
│              DIFFERENCE = 180,000 healthy life years saved     │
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

## How Milestones Work

The impact only "activates" when milestones are verified:

```
┌─────────────────────────────────────────────────────────────────┐
│                    MILESTONE-LINKED IMPACT                      │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  YEAR 1: Project starts                                        │
│          └─► No impact yet (law being drafted)                 │
│                                                                 │
│  YEAR 2: Milestone verified: "Tax law published in gazette"    │
│          └─► Impact ACTIVATES                                  │
│          └─► Incidence multiplier 0.90 kicks in                │
│          └─► Next funding tranche released                     │
│                                                                 │
│  YEAR 3+: Impact continues as long as tax remains in effect    │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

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
| Incidence Multiplier | 0.90      | 10% fewer people get sick                                  |
| Disease Utility      | 0.68      | A year with tobacco disease is worth 68% of a healthy year |
| Effect Starts        | Year 2    | After tax law is officially published                      |
| Effect Duration      | Permanent | As long as tax stays in place                              |


## Milestone Trigger

```
Milestone: "Excise tax regulation published in official gazette"
           ↓
When verified → Incidence multiplier = 0.90 activates
             → Impact calculation begins from that year
             → Next funding tranche released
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
| Incidence Multiplier | 0.92      | 8% fewer people get heart disease              |
| Mortality Multiplier | 0.94      | 6% fewer deaths among those with disease       |
| Disease Utility      | 0.74      | A year with CVD is worth 74% of a healthy year |
| Effect Starts        | Year 3    | After food companies have reformulated         |
| Ramp-up              | Years 1-3 | Gradual effect as compliance increases         |


## How This Differs from Tobacco Example

```
┌─────────────────────────────────────────────────────────────────┐
│                    KEY DIFFERENCE: GRADUAL RAMP-UP              │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  TOBACCO TAX:                                                   │
│  Year 1: No effect                                             │
│  Year 2: FULL effect (law passed = immediate impact)          │
│                                                                 │
│  SALT REDUCTION:                                               │
│  Year 1: 0% effect (regulations being drafted)                 │
│  Year 2: 50% effect (some products reformulated)               │
│  Year 3: 100% effect (full compliance achieved)                │
│                                                                 │
│  The system handles this gradual phase-in automatically        │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

## Milestone Trigger

```
Milestone: "Food safety authority confirms 80%+ product compliance"
           ↓
When verified → Full incidence multiplier = 0.92 activates
             → Impact calculation reaches full effect
             → Next funding tranche released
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
│         ↓                                                              │
│   2. BASELINE DATA         System fetches health data for country      │
│         ↓                                                              │
│   3. AI EVIDENCE           AI finds intervention effectiveness        │
│         ↓                                                              │
│   4. SIMULATION            System runs with/without scenarios          │
│         ↓                                                              │
│   5. IMPACT REPORT         Output: HLY gained + dollar value          │
│         ↓                                                              │
│   6. MILESTONE TRACKING    Updates when milestones verified            │
│                                                                        │
└────────────────────────────────────────────────────────────────────────┘
```

## Key Concepts


| Concept                                   | Simple Explanation                                                                                                |
| ----------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| **HLY (Healthy Life Years)**              | Years of life at full health. If someone lives 10 years with a disease that reduces quality by 30%, that's 7 HLY. |
| **Incidence Multiplier**                  | How much the intervention reduces new disease cases. 0.90 = 10% reduction.                                        |
| **VSLY (Value of Statistical Life Year)** | Dollar value placed on one year of healthy life. Used to convert HLY to dollars.                                  |
| **Milestone Trigger**                     | A verified checkpoint that activates the impact calculation.                                                      |
| **Baseline vs Intervention**              | Two scenarios compared: what happens without the project vs. with the project.                                    |
