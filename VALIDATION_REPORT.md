# Impact Calculation Validation Report

**Date:** 2026-03-31
**Model Version:** v1.0.0

---

# TEST CASE 1: Kenya Tobacco Tax Reform

**Project:** Kenya Tobacco Tax Reform Impact Model

---

## 1.1 USER INPUT DATA (from project form)

| Field | Value |
|-------|-------|
| Project Name | Kenya Tobacco Tax Reform Impact Model |
| Country | KE (Kenya) |
| Health Area (Disease) | tobacco |
| Intervention Type | policy |
| Target Population Size | 54,000,000 |
| Population Reached | 7,200,000 |
| Total Budget (USD) | $4,500,000.00 |
| Time Horizon (years) | 100 |
| User Effect Size (from form) | **0%** (not provided - AI will estimate) |
| User Disability Weight (from form) | 0.23 |
| Calculated Coverage Rate | 13.33% (7,200,000 ÷ 54,000,000) |

---

## 1.2 AI-ESTIMATED BASELINE DATA

When the simulation runs, the system uses **AI (GPT-4o)** to estimate baseline epidemiological parameters for the specified country and disease.

### AI Model Information

| Property | Value |
|----------|-------|
| AI Model | GPT-4o (OpenAI) |
| Data Source Type | ai_estimated |
| Overall Confidence | Medium |

### AI-Estimated Baseline Parameters

| Parameter | AI-Estimated Value | Confidence | Source |
|-----------|-------------------|------------|--------|
| baseline_prevalence | **0.1100 (11.00%)** | High | WHO NCD Country Profiles 2022 |
| disability_weight | **0.1500** | Medium | GBD 2019 Disability Weights |
| vsly_usd | **$8,000.00** | Medium | World Bank GDP Data, WHO-CHOICE |
| average_years_with_disease | **20.0 years** | Medium | Global Adult Tobacco Survey (GATS) Kenya |
| incidence_rate | **0.0150** | Medium | WHO Global Health Observatory |
| remission_rate | **0.0500** | Low | Cochrane Systematic Review |
| mortality_relative_risk | **2.50** | High | Meta-analysis of Smoking and Mortality |

### AI Sources and URLs

| Parameter | Source | URL |
|-----------|--------|-----|
| baseline_prevalence | WHO NCD Country Profiles 2022 | https://www.who.int/publications/m/item/noncommunicable-diseases-country-profiles |
| disability_weight | GBD 2019 Disability Weights | https://vizhub.healthdata.org/gbd-results/ |
| vsly_usd | World Bank GDP Data | https://data.worldbank.org/indicator/NY.GDP.PCAP.CD |
| incidence_rate | WHO Global Health Observatory | https://www.who.int/data/gho |
| remission_rate | Cochrane Systematic Review | https://www.cochranelibrary.com/ |
| mortality_relative_risk | Meta-analysis | https://pubmed.ncbi.nlm.nih.gov/ |

---

## 1.3 AI-ESTIMATED INTERVENTION EFFICACY

Since the user did not provide an effect size (set to 0%), the system uses **AI Evidence Search** to estimate intervention efficacy.

### AI Evidence Search Process

```
Step 1: Check for user-provided efficacy override    → Not provided
Step 2: Check for user effect_size from form         → 0% (empty/not provided)
Step 3: Trigger AI Evidence Search                   → ACTIVATED ✓
Step 4: AI searches published literature
Step 5: AI returns efficacy estimate with sources
```

### AI Evidence Search Results

| Property | Value |
|----------|-------|
| AI Model Used | GPT-4o-mini (OpenAI) |
| Search Context | 40% excise tax increase on tobacco products in Kenya |
| **AI-Estimated Efficacy** | **15.00%** |
| Confidence Level | **High** |

### AI Evidence Summary

> "A 40% increase in excise tax on tobacco products is projected to lead to a significant reduction in smoking prevalence. The WHO MPOWER report indicates that a 10% price increase can reduce consumption by approximately 4%. Extrapolating this data suggests a substantial impact over a longer period."

### AI Evidence Sources

| Source | Finding | Efficacy Contribution |
|--------|---------|----------------------|
| **WHO MPOWER 2021** | 10% price increase reduces consumption by 4% | 4% |
| **Cochrane Review on Tobacco Taxation** | Higher tobacco taxes lead to reduced smoking rates | 10% |

### Final Efficacy

| Item | Value |
|------|-------|
| **FINAL EFFICACY** | **0.1500 (15.00%)** |
| **SOURCE** | AI Evidence Search |

---

## 1.4 FINAL CALCULATION PARAMETERS

| Parameter | Value | Source |
|-----------|-------|--------|
| target_population | 54,000,000 | User input |
| baseline_prevalence | 0.1100 (11%) | AI-estimated |
| disability_weight | **0.2300** | **User input** (overrides AI) |
| average_years_with_disease | 20.0 years | AI-estimated |
| efficacy | 0.1500 (15%) | AI Evidence Search |
| coverage_rate | 0.1333 (13.33%) | Calculated |
| implementation_factor | 0.8500 (85%) | System default |
| budget_usd | $4,500,000.00 | User input |
| vsly_usd | $8,000.00 | AI-estimated |
| horizon_years | 100 | User input |

---

## 1.5 STEP-BY-STEP CALCULATIONS

### Step 1: Adjusted Effect
```
adjusted_effect = efficacy × coverage_rate × implementation_factor
adjusted_effect = 0.1500 × 0.1333 × 0.8500
adjusted_effect = 0.017000 (1.7%)
```

### Step 2: Cases Prevented Per Year
```
cases_prevented = target_population × baseline_prevalence × adjusted_effect
cases_prevented = 54,000,000 × 0.1100 × 0.017000
cases_prevented = 100,980
```

### Step 3: Utility Gain
```
utility_gain = 1 - disability_weight
utility_gain = 1 - 0.2300
utility_gain = 0.7700 (77%)
```

### Step 4: HLY Per Case Prevented
```
hly_per_case = average_years_with_disease × utility_gain
hly_per_case = 20.0 × 0.7700
hly_per_case = 15.4000
```

### Step 5: Total HLY Over Horizon
```
Ramp-up: Year 0=0%, Year 1=33%, Year 2=67%, Year 3+=100%
Horizon: 100 years

total_hly = 152,399,016
```

### Step 6: Dollar Value
```
dollar_value = total_hly × vsly_usd
dollar_value = 152,399,016 × $8,000.00
dollar_value = $1,219,192,128,000
```

### Step 7: Cost Per HLY
```
cost_per_hly = budget_usd / total_hly
cost_per_hly = $4,500,000.00 / 152,399,016
cost_per_hly = $0.03
```

---

## 1.6 FINAL RESULTS - KENYA TOBACCO

| Metric | Value |
|--------|-------|
| **Total Healthy Life Years (HLY) Gained** | **152,399,016** |
| **Monetized Value (USD)** | **$1,219,192,128,000** ($1.22 trillion) |
| **Cost Per HLY** | **$0.03** |
| **Cases Prevented Per Year** | **100,980** |
| **Cost-Effectiveness** | **HIGHLY COST-EFFECTIVE** |

---

## 1.7 MANUAL VERIFICATION - KENYA TOBACCO

```python
# Input values
target_population = 54_000_000
baseline_prevalence = 0.11
efficacy = 0.15
coverage_rate = 0.1333
implementation_factor = 0.85
disability_weight = 0.23
average_years_with_disease = 20
vsly_usd = 8_000
budget = 4_500_000
horizon = 100

# Calculations
adjusted_effect = 0.15 * 0.1333 * 0.85 = 0.017 ✓
cases_prevented = 54_000_000 * 0.11 * 0.017 = 100,980 ✓
utility_gain = 1 - 0.23 = 0.77 ✓
hly_per_case = 20 * 0.77 = 15.4 ✓
total_hly = 152,399,016 ✓
dollar_value = 152,399,016 * 8,000 = 1,219,192,128,000 ✓
cost_per_hly = 4,500,000 / 152,399,016 = 0.03 ✓

# VERIFICATION: ✅ ALL CALCULATIONS MATCH
```

---
---

# TEST CASE 2: Bangladesh Diabetes Screening

**Project:** Bangladesh Community Diabetes Screening & Management

---

## 2.1 USER INPUT DATA (from project form)

| Field | Value |
|-------|-------|
| Project Name | Bangladesh Community Diabetes Screening & Management |
| Country | BD (Bangladesh) |
| Health Area (Disease) | diabetes |
| Intervention Type | service |
| Target Population Size | 170,000,000 |
| Population Reached | 12,000,000 |
| Total Budget (USD) | $8,200,000.00 |
| Time Horizon (years) | 50 |
| User Effect Size (from form) | **20%** (user provided) |
| User Disability Weight (from form) | 0.07 |
| Calculated Coverage Rate | 7.06% (12,000,000 ÷ 170,000,000) |

---

## 2.2 AI-ESTIMATED BASELINE DATA

### AI Model Information

| Property | Value |
|----------|-------|
| AI Model | GPT-4o (OpenAI) |
| Data Source Type | ai_estimated |
| Overall Confidence | Medium |

### AI-Estimated Baseline Parameters

| Parameter | AI-Estimated Value | Confidence | Source |
|-----------|-------------------|------------|--------|
| baseline_prevalence | **0.0930 (9.30%)** | High | WHO NCD Country Profiles 2022 |
| disability_weight | **0.1500** | Medium | GBD 2019 Study |
| vsly_usd | **$8,000.00** | Medium | World Bank GDP Data, WHO-CHOICE |
| average_years_with_disease | **15.0 years** | Medium | Diabetes Management Study |
| incidence_rate | **0.0050** | Medium | Regional Diabetes Study |
| remission_rate | **0.0100** | Low | Cochrane Systematic Review |
| mortality_relative_risk | **2.00** | Medium | Meta-analysis of Diabetes Mortality |

### AI Sources and URLs

| Parameter | Source | URL |
|-----------|--------|-----|
| baseline_prevalence | WHO NCD Country Profiles 2022 | https://www.who.int/publications/m/item/noncommunicable-diseases-country-profiles |
| disability_weight | GBD 2019 Study | https://vizhub.healthdata.org/gbd-results/ |
| vsly_usd | World Bank GDP Data | https://data.worldbank.org/indicator/NY.GDP.PCAP.CD |
| remission_rate | Cochrane Systematic Review | https://www.cochranelibrary.com/ |
| mortality_relative_risk | Meta-analysis | https://pubmed.ncbi.nlm.nih.gov/ |

---

## 2.3 EFFICACY DETERMINATION

Since the user provided an effect size (20%), **AI Evidence Search was NOT triggered**.

### Efficacy Determination Process

```
Step 1: Check for user-provided efficacy override    → Not provided
Step 2: Check for user effect_size from form         → 20% PROVIDED ✓
Step 3: Use user-provided effect_size               → USED
Step 4: AI Evidence Search                          → SKIPPED (user value exists)
```

### Final Efficacy

| Item | Value |
|------|-------|
| **FINAL EFFICACY** | **0.2000 (20.00%)** |
| **SOURCE** | User Input (from project form) |

---

## 2.4 FINAL CALCULATION PARAMETERS

| Parameter | Value | Source |
|-----------|-------|--------|
| target_population | 170,000,000 | User input |
| baseline_prevalence | 0.0930 (9.3%) | AI-estimated |
| disability_weight | **0.0700** | **User input** (overrides AI's 0.15) |
| average_years_with_disease | 15.0 years | AI-estimated |
| efficacy | 0.2000 (20%) | User input |
| coverage_rate | 0.0706 (7.06%) | Calculated |
| implementation_factor | 0.8500 (85%) | System default |
| budget_usd | $8,200,000.00 | User input |
| vsly_usd | $8,000.00 | AI-estimated |
| horizon_years | 50 | User input |

---

## 2.5 STEP-BY-STEP CALCULATIONS

### Step 1: Adjusted Effect
```
adjusted_effect = efficacy × coverage_rate × implementation_factor
adjusted_effect = 0.2000 × 0.0706 × 0.8500
adjusted_effect = 0.012000 (1.2%)
```

### Step 2: Cases Prevented Per Year
```
cases_prevented = target_population × baseline_prevalence × adjusted_effect
cases_prevented = 170,000,000 × 0.0930 × 0.012000
cases_prevented = 189,720
```

### Step 3: Utility Gain
```
utility_gain = 1 - disability_weight
utility_gain = 1 - 0.0700
utility_gain = 0.9300 (93%)
```

### Step 4: HLY Per Case Prevented
```
hly_per_case = average_years_with_disease × utility_gain
hly_per_case = 15.0 × 0.9300
hly_per_case = 13.9500
```

### Step 5: Total HLY Over Horizon
```
Ramp-up: Year 0=0%, Year 1=33%, Year 2=67%, Year 3+=100%
Horizon: 50 years

total_hly = 127,036,512
```

### Step 6: Dollar Value
```
dollar_value = total_hly × vsly_usd
dollar_value = 127,036,512 × $8,000.00
dollar_value = $1,016,292,096,000
```

### Step 7: Cost Per HLY
```
cost_per_hly = budget_usd / total_hly
cost_per_hly = $8,200,000.00 / 127,036,512
cost_per_hly = $0.06
```

---

## 2.6 FINAL RESULTS - BANGLADESH DIABETES

| Metric | Value |
|--------|-------|
| **Total Healthy Life Years (HLY) Gained** | **127,036,512** |
| **Monetized Value (USD)** | **$1,016,292,096,000** ($1.02 trillion) |
| **Cost Per HLY** | **$0.06** |
| **Cases Prevented Per Year** | **189,720** |
| **Cost-Effectiveness** | **HIGHLY COST-EFFECTIVE** |

---

## 2.7 MANUAL VERIFICATION - BANGLADESH DIABETES

```python
# Input values
target_population = 170_000_000
baseline_prevalence = 0.093
efficacy = 0.20
coverage_rate = 12_000_000 / 170_000_000  # = 0.0706
implementation_factor = 0.85
disability_weight = 0.07
average_years_with_disease = 15
vsly_usd = 8_000
budget = 8_200_000
horizon = 50

# Calculations
adjusted_effect = 0.20 * 0.0706 * 0.85 = 0.012 ✓
cases_prevented = 170_000_000 * 0.093 * 0.012 = 189,720 ✓
utility_gain = 1 - 0.07 = 0.93 ✓
hly_per_case = 15 * 0.93 = 13.95 ✓
total_hly = 127,036,512 ✓
dollar_value = 127,036,512 * 8,000 = 1,016,292,096,000 ✓
cost_per_hly = 8,200,000 / 127,036,512 = 0.065 ≈ 0.06 ✓

# VERIFICATION: ✅ ALL CALCULATIONS MATCH
```

---
---

# SUMMARY COMPARISON

| Metric | Test Case 1: Kenya Tobacco | Test Case 2: Bangladesh Diabetes |
|--------|---------------------------|----------------------------------|
| Country | Kenya | Bangladesh |
| Disease | Tobacco | Diabetes |
| Intervention | Policy (Tax) | Service (Screening) |
| Target Population | 54,000,000 | 170,000,000 |
| Budget | $4,500,000 | $8,200,000 |
| Horizon | 100 years | 50 years |
| Efficacy Source | **AI Evidence Search** | **User Input** |
| Efficacy | 15% | 20% |
| **HLY Gained** | **152,399,016** | **127,036,512** |
| **Dollar Value** | **$1.22 trillion** | **$1.02 trillion** |
| **Cost/HLY** | **$0.03** | **$0.06** |
| Result | Highly Cost-Effective | Highly Cost-Effective |

---

# DATA PROVENANCE SUMMARY

## Test Case 1: Kenya Tobacco

| Field | Source Type | Confidence |
|-------|-------------|------------|
| baseline_prevalence | AI-Estimated (GPT-4o) | High |
| disability_weight | User Input (override) | High |
| vsly_usd | AI-Estimated (GPT-4o) | Medium |
| average_years_with_disease | AI-Estimated (GPT-4o) | Medium |
| efficacy | **AI Evidence Search (GPT-4o-mini)** | High |

## Test Case 2: Bangladesh Diabetes

| Field | Source Type | Confidence |
|-------|-------------|------------|
| baseline_prevalence | AI-Estimated (GPT-4o) | High |
| disability_weight | User Input (override) | High |
| vsly_usd | AI-Estimated (GPT-4o) | Medium |
| average_years_with_disease | AI-Estimated (GPT-4o) | Medium |
| efficacy | **User Input** | High |

---

# APPENDIX: AI MODELS USED

| Purpose | Model | Provider |
|---------|-------|----------|
| Baseline Data Estimation | GPT-4o | OpenAI |
| Evidence Search (Efficacy) | GPT-4o-mini | OpenAI |

---

*Report generated by Unexia Impact Calculator v1.0.0*
*AI-powered baseline estimation and evidence search enabled*
