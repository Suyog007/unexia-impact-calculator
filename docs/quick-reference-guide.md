# Unexia Impact Calculator
## Quick Reference Guide

---

## What We Do (In One Sentence)

**Unexia calculates how many healthy years of life a health program will save and whether it's worth the investment.**

---

## The Core Formula

```
┌─────────────────────────────────────────────────────────────────┐
│                                                                 │
│                          BUDGET                                 │
│   Cost per HLY  =  ─────────────────                            │
│                     HLY Gained                                  │
│                                                                 │
│   Dollar Value  =  HLY Gained  ×  VSLY                          │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

**If Cost per HLY is LOW** → Good investment (efficient use of money)
**If Dollar Value is HIGH** → Big societal benefit

---

## Key Terms Cheat Sheet

### Primary Metrics

| Term | What It Is | Analogy |
|------|-----------|---------|
| **HLY** (Healthy Life Years) | Years of life in good health | Like "quality miles" on a car vs just "miles" |
| **VSLY** (Value of Statistical Life Year) | Dollar value of 1 healthy year | Like the "price tag" on a year of health |
| **Cost per HLY** | Dollars spent to gain 1 HLY | Like "cost per mile" for a vehicle |

### Input Parameters

| Term | What It Is | Example |
|------|-----------|---------|
| **Prevalence** | % of population with the disease | 27% of adults smoke |
| **Incidence** | New cases per year (rate) | 5% of non-smokers start smoking |
| **Efficacy** | How well the intervention works | Tax reduces smoking by 10% |
| **Coverage** | % of population reached | 85% of smokers affected by tax |
| **Disability Weight** | Disease severity (0-1) | 0.32 for smoking-related illness |

### Time & Money

| Term | What It Is | Example |
|------|-----------|---------|
| **Horizon** | How many years we simulate | 50 years |
| **Discount Rate** | Future benefits worth less today | 3% per year |
| **Budget** | Total program cost | $1.5 million |

---

## The Flow (5 Steps)

```
    ┌──────────┐     ┌──────────┐     ┌──────────┐     ┌──────────┐     ┌──────────┐
    │          │     │          │     │          │     │          │     │          │
    │  INPUT   │ ──► │    AI    │ ──► │  SIMULATE│ ──► │ COMPARE  │ ──► │ RESULTS  │
    │          │     │          │     │          │     │          │     │          │
    └──────────┘     └──────────┘     └──────────┘     └──────────┘     └──────────┘
         │                │                │                │                │
         ▼                ▼                ▼                ▼                ▼
    User enters      AI finds         Run life        Baseline vs      HLY gained
    project info     missing data     table model     intervention     Cost per HLY
                     from sources                                      Dollar value
```

---

## Real Example at a Glance

### Kenya Salt Reduction Campaign

| What We Know | Value |
|--------------|-------|
| Country | Kenya |
| Target Population | 3.6 million adults |
| Intervention | Reduce salt intake |
| Efficacy | 8% reduction in cardiovascular disease |
| Coverage | 60% of population |
| Budget | $2.1 million |
| Time Horizon | 50 years |

| What Unexia Calculates | Value |
|------------------------|-------|
| **HLY Gained** | 287,000 healthy years |
| **Cost per HLY** | $7.31 |
| **Dollar Value** | $12 billion |
| **Verdict** | Highly cost-effective |

---

## Is It Cost-Effective?

Use this simple rule (WHO guideline):

```
┌─────────────────────────────────────────────────────────────────┐
│                                                                 │
│   Cost per HLY  <  Country's GDP per capita                     │
│                                                                 │
│   YES = Highly cost-effective (green light)                     │
│   NO  = May not be worth it (needs review)                      │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

**Examples:**

| Country | GDP/capita | Cost per HLY | Verdict |
|---------|------------|--------------|---------|
| Kenya | ~$2,000 | $7 | EXCELLENT |
| Georgia | ~$6,000 | $16 | EXCELLENT |
| USA | ~$75,000 | $500 | Good |

---

## The Two Scenarios

Unexia always compares two worlds:

```
┌─────────────────────────┐         ┌─────────────────────────┐
│                         │         │                         │
│   BASELINE              │         │   INTERVENTION          │
│   (Do Nothing)          │         │   (Run the Program)     │
│                         │         │                         │
│   • Disease continues   │         │   • Disease reduced     │
│   • More people sick    │         │   • Fewer people sick   │
│   • More deaths         │         │   • Fewer deaths        │
│   • Lower HLY           │         │   • Higher HLY          │
│                         │         │                         │
└─────────────────────────┘         └─────────────────────────┘
              │                                   │
              └───────────┐       ┌───────────────┘
                          │       │
                          ▼       ▼
                    ┌─────────────────┐
                    │                 │
                    │  DIFFERENCE =   │
                    │  HLY GAINED     │
                    │                 │
                    └─────────────────┘
```

---

## Common Questions

**Q: Why not just count lives saved?**
A: Because preventing blindness matters even if no one dies. HLY captures both lives saved AND quality of life improved.

**Q: Why does VSLY vary by country?**
A: It reflects what that society can afford to spend on health, not the "worth" of people. A poor country may spend $5,000/year while a rich country spends $150,000/year.

**Q: What if the AI estimates are wrong?**
A: Users can override any AI estimate with their own data. The system tracks where each number came from (provenance).

**Q: How accurate is this?**
A: It's a model - a simplified version of reality. But it uses the same methods as academic health economists, just faster.

---

## Visual Summary

```
                    UNEXIA IN ONE PICTURE
                    ─────────────────────

     INPUTS                  MAGIC                   OUTPUTS
   ──────────              ─────────               ──────────

   Country          ┌─────────────────────┐      HLY Gained
   Disease          │                     │      ───────────
   Population  ───► │   AI + Life Table   │ ───► Cost per HLY
   Intervention     │       Engine        │      ───────────
   Budget           │                     │      Dollar Value
   Timeline         └─────────────────────┘


              "Is this health investment worth it?"
                              │
                              ▼
                  ┌─────────────────────┐
                  │  YES: Low cost/HLY  │
                  │  NO: High cost/HLY  │
                  └─────────────────────┘
```

---

## Need More Detail?

| Document | What It Covers |
|----------|---------------|
| `onboarding-presentation.md` | Full walkthrough with examples |
| `CLAUDE.md` | Technical architecture |
| `client-docs/multistate_lifetable_notes.pdf` | Mathematical foundations |
| `client-docs/impl_supplement.pdf` | Implementation details |

---

*Unexia Impact Calculator - Making health investment decisions evidence-based.*
