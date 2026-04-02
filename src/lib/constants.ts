export const NAV_SECTIONS = [
  { id: "s1", num: "01", label: "Project Identity" },
  { id: "s2", num: "02", label: "Target Population" },
  { id: "s3", num: "03", label: "Intervention" },
  { id: "s4", num: "04", label: "Evidence" },
  { id: "s4b", num: "04b", label: "Life Table Inputs" },
  { id: "s5", num: "05", label: "Timeline" },
  { id: "s6", num: "06", label: "Budget" },
  { id: "s7", num: "07", label: "Milestones" },
  { id: "s8", num: "08", label: "Model Parameters" },
  { id: "s9", num: "09", label: "Indicators & MRV" },
] as const;

export const REPORT_SECTIONS = [
  { id: "r1", num: "01", label: "Project Overview" },
  { id: "r2", num: "02", label: "Project Context" },
  { id: "r3", num: "03", label: "Impact Results" },
  { id: "r4", num: "04", label: "Evidence Library" },
  { id: "r5", num: "05", label: "Model Parameters" },
  { id: "r6", num: "06", label: "Milestones & Disbursements" },
  { id: "r7", num: "07", label: "Oracle Live Feed" },
  { id: "r8", num: "08", label: "Economic Valuation" },
] as const;

export const FUNDER_OPTIONS = [
  { value: "h4lf", label: "UN Health4Life Fund (H4LF)" },
  { value: "gf", label: "Global Fund" },
  { value: "gavi", label: "Gavi" },
  { value: "usaid", label: "USAID" },
  { value: "fcdo", label: "FCDO" },
  { value: "gates", label: "Bill & Melinda Gates Foundation" },
  { value: "wb", label: "World Bank" },
  { value: "other", label: "Other" },
] as const;

export const LEAD_AGENCY_OPTIONS = [
  { value: "who", label: "WHO" },
  { value: "undp", label: "UNDP" },
  { value: "unicef", label: "UNICEF" },
  { value: "unfpa", label: "UNFPA" },
  { value: "na", label: "Not applicable" },
] as const;

export const HEALTH_AREA_GROUPS = [
  {
    label: "NCD Risk Factors",
    items: [
      { value: "tobacco", label: "Tobacco control" },
      { value: "alcohol", label: "Alcohol reduction" },
      { value: "diet", label: "Dietary improvement (salt/sugar/fat)" },
      { value: "physical", label: "Physical activity promotion" },
      { value: "air", label: "Air quality / clean cookstoves" },
    ],
  },
  {
    label: "NCD Disease Areas",
    items: [
      { value: "cvd", label: "Cardiovascular disease" },
      { value: "diabetes", label: "Diabetes" },
      { value: "cancer", label: "Cancer" },
      { value: "crd", label: "Chronic respiratory disease" },
      { value: "mental", label: "Mental health" },
    ],
  },
  {
    label: "Other Global Health",
    items: [
      { value: "malaria", label: "Malaria" },
      { value: "tb", label: "Tuberculosis" },
      { value: "hiv", label: "HIV/AIDS" },
      { value: "mch", label: "Maternal & child health" },
      { value: "nutrition", label: "Nutrition / stunting" },
      { value: "uhc", label: "Universal health coverage" },
      { value: "other-health", label: "Other" },
    ],
  },
] as const;

export const IMPL_TIER_OPTIONS = [
  { value: "t1", label: "Tier 1 — Digital participation & reporting" },
  { value: "t2", label: "Tier 2 — Impact-linked financing" },
  { value: "t3", label: "Tier 3 — Integrated impact-finance ecosystem" },
] as const;

export const SEX_DISAGG_OPTIONS = [
  { value: "both", label: "Both (combined)" },
  { value: "female", label: "Female only" },
  { value: "male", label: "Male only" },
  { value: "separate", label: "Separate male / female models" },
] as const;

export const INTERVENTION_TYPE_OPTIONS = [
  { value: "policy", label: "Policy & legislation (tax, ban, regulation)" },
  { value: "service", label: "Health service delivery (screening, treatment)" },
  { value: "bcc", label: "Behaviour change communication" },
  { value: "hss", label: "Health system strengthening" },
  { value: "env", label: "Environmental / structural change" },
  { value: "multiple", label: "Multiple (combined)" },
] as const;

export const WHO_CLASS_OPTIONS = [
  { value: "best-buy", label: "Best Buy (<I$100/DALY)" },
  { value: "good-buy", label: "Good Buy (I$100-500/DALY)" },
  { value: "recommended", label: "Other recommended intervention" },
  { value: "not-assessed", label: "Not yet assessed" },
] as const;

export const PARAM_CHANGED_OPTIONS = [
  { value: "incidence", label: "Disease / risk factor incidence ↓" },
  { value: "mortality", label: "Disease-state mortality ↓" },
  { value: "remission", label: "Remission / recovery rate ↑" },
  { value: "utility", label: "Health utility / quality of life ↑" },
  { value: "param-multiple", label: "Multiple parameters" },
] as const;

export const EFFECT_DURATION_OPTIONS = [
  { value: "permanent", label: "Permanent (sustained policy/structural)" },
  { value: "timelimited", label: "Time-limited (specify in notes)" },
  { value: "ramping", label: "Ramping (gradual build-up)" },
] as const;

export const EVIDENCE_TYPE_OPTIONS = [
  { value: "meta-analysis", label: "Meta-analysis" },
  { value: "rct", label: "RCT" },
  { value: "observational", label: "Observational" },
  { value: "survey", label: "National survey" },
  { value: "expert", label: "Expert guidance" },
  { value: "lifetable", label: "Life table" },
  { value: "disability", label: "Disability weight" },
  { value: "vsly", label: "VSLY / Valuation" },
] as const;

export const VSLY_SOURCE_OPTIONS = [
  { value: "oia-2024", label: "Australia OIA 2024 (PPP-adjusted)" },
  { value: "wb-vsl", label: "World Bank VSL estimates" },
  { value: "country", label: "Country-specific study" },
  { value: "default", label: "Use default (Oracle will select)" },
] as const;

export const LIFE_TABLE_SOURCE_OPTIONS = [
  { value: "un-wpp-2024", label: "UN WPP 2024 (recommended)" },
  { value: "who-gho", label: "WHO Global Health Observatory" },
  { value: "national", label: "National life table (upload)" },
] as const;

export const REMISSION_APPLICABLE_OPTIONS = [
  { value: "yes", label: "Yes — disease is reversible" },
  { value: "no", label: "No — chronic/permanent condition" },
  { value: "partial", label: "Partial — some recovery possible" },
] as const;

export const YES_NO_OPTIONS = [
  { value: "yes", label: "Yes" },
  { value: "no", label: "No" },
] as const;

export const HORIZON_OPTIONS = [
  { value: "100", label: "100 years (standard)" },
  { value: "50", label: "50 years" },
  { value: "20", label: "20 years" },
  { value: "10", label: "10 years" },
] as const;

export const DISCOUNT_RATE_OPTIONS = [
  { value: "0", label: "0% (v1 standard — no discounting)" },
  { value: "3", label: "3% (sensitivity case)" },
  { value: "5", label: "5% (sensitivity case)" },
] as const;

export const AGE_WEIGHTING_OPTIONS = [
  { value: "none", label: "None (v1 standard)" },
  { value: "daly", label: "DALY age weights (sensitivity)" },
] as const;

export const CURRENCY_OPTIONS = [
  { value: "usd", label: "USD" },
  { value: "eur", label: "EUR" },
  { value: "gbp", label: "GBP" },
  { value: "aud", label: "AUD" },
  { value: "local", label: "Local currency" },
] as const;

export const INDICATOR_LEVEL_OPTIONS = [
  { value: "impact", label: "Impact" },
  { value: "outcome", label: "Outcome" },
  { value: "output", label: "Output" },
] as const;

/** Lookup a label from a constant options array by value */
export function getLabel(
  options: ReadonlyArray<{ value: string; label: string }>,
  value: string
): string {
  return options.find((o) => o.value === value)?.label ?? value;
}

/** Lookup a label from grouped options (like health areas) */
export function getGroupedLabel(
  groups: ReadonlyArray<{ label: string; items: ReadonlyArray<{ value: string; label: string }> }>,
  value: string
): string {
  for (const group of groups) {
    const item = group.items.find((i) => i.value === value);
    if (item) return item.label;
  }
  return value;
}
