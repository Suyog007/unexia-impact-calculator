# Unexia Impact Calculator
## Understanding Health Impact Assessment

---

# What is Unexia?

**Unexia is a tool that helps organizations answer one critical question:**

> "If we invest money in a health program, how many healthy years of life will we save?"

Think of it as a **calculator for health investments** - helping donors, governments, and NGOs make smarter decisions about where to spend their health budgets.

---

# The Problem We Solve

Imagine you're a health ministry with $1 million to spend. You have two options:

| Option A | Option B |
|----------|----------|
| Tobacco control program | Salt reduction campaign |
| Costs $1 million | Costs $1 million |
| ??? lives improved | ??? lives improved |

**Without Unexia:** You're guessing which is better.

**With Unexia:** You know exactly which program saves more healthy years of life per dollar spent.

---

# Key Concepts (The Building Blocks)

## 1. HLY - Healthy Life Years

**What it means:** The number of years lived in good health.

**Simple Example:**
- A person lives 80 years total
- They spend 10 years with a chronic disease (reduced quality of life)
- Their HLY might be calculated as ~75 years (accounting for reduced health quality)

**Why it matters:** Not all years of life are equal. A year lived in full health is more valuable than a year lived with severe illness.

---

## 2. VSLY - Value of a Statistical Life Year

**What it means:** The dollar value society places on one year of healthy life.

**Simple Example:**
- In the USA, VSLY might be ~$150,000
- In Kenya, VSLY might be ~$5,000
- This reflects economic differences, not human worth

**Why it matters:** It lets us translate health gains into dollar values, making it easier to compare with costs.

---

## 3. Cost per HLY

**What it means:** How much does it cost to gain one healthy year of life?

**Formula:**
```
Cost per HLY = Total Program Cost / Total HLY Gained
```

**Example:**
- Program costs: $1,000,000
- HLY gained: 50,000
- Cost per HLY = $20

**Why it matters:** Lower cost per HLY = more efficient program = better use of money.

---

## 4. Disability Weight

**What it means:** How much does a disease reduce quality of life? (0 = no effect, 1 = as bad as death)

**Examples:**
| Condition | Disability Weight |
|-----------|------------------|
| Mild anxiety | 0.03 |
| Diabetes (controlled) | 0.07 |
| Blindness | 0.19 |
| Severe depression | 0.66 |

**Why it matters:** Diseases that cause more disability have bigger impact when prevented.

---

# How Unexia Works: The Flow

```
┌─────────────────────────────────────────────────────────────────────┐
│                                                                     │
│   STEP 1: USER INPUTS                                               │
│   ─────────────────────                                             │
│   • Country (e.g., Kenya)                                           │
│   • Disease (e.g., Cardiovascular disease)                          │
│   • Target population (e.g., 500,000 adults)                        │
│   • Intervention type (e.g., Salt reduction campaign)               │
│   • Budget (e.g., $2 million)                                       │
│   • Time horizon (e.g., 10 years)                                   │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────┐
│                                                                     │
│   STEP 2: AI ESTIMATION                                             │
│   ─────────────────────                                             │
│   Our AI fills in the gaps by finding:                              │
│   • Disease prevalence (how common is it?)                          │
│   • Mortality rates (how deadly is it?)                             │
│   • Intervention effectiveness (how well does it work?)             │
│   • Local economic values (VSLY for that country)                   │
│                                                                     │
│   Sources: WHO, Global Burden of Disease, published research        │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────┐
│                                                                     │
│   STEP 3: LIFE TABLE ENGINE (The Math)                              │
│   ───────────────────────────────────                               │
│                                                                     │
│   Simulates what happens to the population over time:               │
│                                                                     │
│   WITHOUT intervention:          WITH intervention:                 │
│   ┌──────────┐                   ┌──────────┐                       │
│   │ Healthy  │──disease──►│Sick│ │ Healthy  │──less disease──►│Sick││
│   │  People  │◄──recover──│    │ │  People  │◄───recover─────│    ││
│   └────┬─────┘            └─┬──┘ └────┬─────┘               └─┬──┘ │
│        │                    │         │                       │     │
│        ▼                    ▼         ▼                       ▼     │
│     Deaths              Deaths     Deaths                 Deaths    │
│     (more)              (more)     (fewer)                (fewer)   │
│                                                                     │
│   Compare the two scenarios → Calculate HLY GAINED                  │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────┐
│                                                                     │
│   STEP 4: RESULTS                                                   │
│   ──────────────                                                    │
│                                                                     │
│   ┌─────────────────────────────────────────────────────────┐       │
│   │                                                         │       │
│   │   Kenya Salt Reduction Campaign                         │       │
│   │   ─────────────────────────────                         │       │
│   │                                                         │       │
│   │   HLY Gained:        287,000 healthy years              │       │
│   │   Dollar Value:      $12 billion                        │       │
│   │   Cost per HLY:      $7.31                              │       │
│   │                                                         │       │
│   │   Verdict: HIGHLY COST-EFFECTIVE                        │       │
│   │                                                         │       │
│   └─────────────────────────────────────────────────────────┘       │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
```

---

# Real World Example: Georgia Tobacco Tax

**The Question:** Should Georgia increase tobacco taxes to reduce smoking?

**Inputs:**
- Country: Georgia
- Target: 450,000 smokers (ages 25-65)
- Intervention: 10% reduction in smoking through higher taxes
- Budget: $1.5 million
- Time horizon: 50 years

**What Unexia Calculated:**

| Metric | Value |
|--------|-------|
| HLY Gained | ~93,000 healthy years |
| Cost per HLY | ~$16 |
| Dollar Value | ~$7.9 billion |

**What This Means:**
- For every $16 spent, one year of healthy life is saved
- The health benefits are worth $7.9 billion to society
- This is an excellent investment (costs $1.5M, returns $7.9B in value)

---

# Why Cost-Effectiveness Matters

## The WHO Threshold

The World Health Organization suggests:

| Cost per HLY | Rating |
|--------------|--------|
| < 1x GDP per capita | Highly cost-effective |
| 1-3x GDP per capita | Cost-effective |
| > 3x GDP per capita | Not cost-effective |

**Example for Kenya (GDP per capita ~$2,000):**
- Salt reduction: $7.31 per HLY → **HIGHLY COST-EFFECTIVE**
- If a program cost $10,000 per HLY → Not cost-effective

---

# The Value Chain

```
Investment → Intervention → Health Improvement → Economic Value
    $           Action          HLY Gained          $ Value

Example:
$2M budget → Salt campaign → 287,000 HLY → $12 billion value
              in Kenya

Return on Investment: 6,000x
```

---

# Who Uses Unexia?

| User | How They Use It |
|------|-----------------|
| **Governments** | Prioritize which health programs to fund |
| **NGOs** | Demonstrate impact to donors |
| **Donors** | Compare effectiveness of different grants |
| **Researchers** | Model health interventions quickly |
| **Health Ministries** | Justify budget allocations |

---

# Key Takeaways

1. **HLY (Healthy Life Years)** = The currency of health impact
   - More HLY gained = more health benefit

2. **VSLY (Value of Statistical Life Year)** = Converts health to dollars
   - Enables comparison with costs

3. **Cost per HLY** = Efficiency metric
   - Lower is better

4. **Unexia automates the complex math**
   - Users input basic info
   - AI fills in the gaps
   - Life table engine calculates impact
   - Results show value of the investment

---

# The Simple Story

> "We help answer: **Is this health investment worth it?**"

Without Unexia:
- Complex calculations requiring epidemiologists
- Weeks or months to get answers
- Expensive consultants

With Unexia:
- Enter basic project details
- Get results in minutes
- Make informed decisions

---

# Glossary of Terms

| Term | Simple Definition |
|------|-------------------|
| **HLY** | Healthy Life Years - years lived in good health |
| **VSLY** | Value of a Statistical Life Year - dollar value of one healthy year |
| **Prevalence** | How common a disease is (% of population affected) |
| **Incidence** | Rate of new disease cases per year |
| **Efficacy** | How well an intervention works (% reduction in disease) |
| **Coverage** | What % of target population receives the intervention |
| **Disability Weight** | How much a disease reduces quality of life (0-1) |
| **Discounting** | Future health benefits are worth slightly less than today's |
| **Cost-effectiveness** | How much health benefit you get per dollar spent |
| **Life Table** | Statistical model tracking a population through time |

---

# Questions?

For technical details, see:
- `CLAUDE.md` - Technical architecture
- `client-docs/` - Mathematical documentation

For the application:
- Visit the web interface
- Create a new project
- Follow the guided form
