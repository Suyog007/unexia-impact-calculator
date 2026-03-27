export type ProjectStatus = "draft" | "submitted" | "complete";

export interface EvidenceRow {
  id: string;
  title: string;
  type: string;
  url: string;
  [key: string]: string;
}

export interface BudgetRow {
  id: string;
  component: string;
  y1: string;
  y2: string;
  y3: string;
  [key: string]: string;
}

export interface MilestoneRow {
  id: string;
  desc: string;
  date: string;
  method: string;
  [key: string]: string;
}

export interface IndicatorRow {
  id: string;
  name: string;
  level: string;
  baseline: string;
  target: string;
  [key: string]: string;
}

export interface ProjectData {
  id: string;
  status: ProjectStatus;
  createdAt: string;
  updatedAt: string;

  // Section 1: Project Identity
  projectName: string;
  projectId: string;
  org: string;
  country: string;
  region: string;
  funder: string;
  leadAgency: string;
  description: string;
  healthArea: string;
  implTier: string;

  // Section 2: Target Population
  popSize: string;
  popReached: string;
  ageMin: string;
  ageMax: string;
  sexDisag: string;
  prevalence: string;
  prevSource: string;
  prevYear: string;
  popDesc: string;

  // Section 3: Intervention
  interventionType: string;
  whoClass: string;
  interventions: string;
  mechanism: string;
  paramChanged: string;
  effectSize: string;
  effectOnset: string;
  effectDuration: string;

  // Section 4: Evidence
  evidenceQuality: string;
  disabilityWeight: string;
  gbdCause: string;
  vslySource: string;
  lifeTableSource: string;
  evidenceRows: EvidenceRow[];

  // Section 5: Timeline
  startDate: string;
  endDate: string;
  horizon: string;
  discountRate: string;
  ageWeighting: string;

  // Section 6: Budget
  totalBudget: string;
  currency: string;
  grantAmount: string;
  budgetRows: BudgetRow[];

  // Section 7: Milestones
  milestoneRows: MilestoneRow[];

  // Section 8: Model Parameters
  modelNotes: string;
  oracleDataSources: string;

  // Section 9: Indicators & MRV
  indicatorRows: IndicatorRow[];
  reportingFreq: string;
  verifier: string;
}

export interface MockProjectOption {
  key: string;
  label: string;
  create: () => ProjectData;
}

function baseMock(overrides: Partial<ProjectData>): ProjectData {
  const now = new Date().toISOString();
  const empty = createEmptyProject();
  return { ...empty, id: crypto.randomUUID(), createdAt: now, updatedAt: now, ...overrides };
}

export const MOCK_PROJECTS: MockProjectOption[] = [
  {
    key: "ke-tobacco",
    label: "Kenya — Tobacco Tax Reform",
    create: () =>
      baseMock({
        projectName: "Kenya Tobacco Tax Reform Impact Model",
        projectId: "KE-TOB-2026-001",
        org: "Kenya Ministry of Health",
        country: "KE",
        region: "Sub-Saharan Africa",
        funder: "h4lf",
        leadAgency: "who",
        description:
          "Prospective impact projection for a 40% excise tax increase on tobacco products in Kenya, targeting a 15% reduction in smoking prevalence over 10 years.",
        healthArea: "tobacco",
        implTier: "t2",
        popSize: "54000000",
        popReached: "7200000",
        ageMin: "15",
        ageMax: "69",
        sexDisag: "both",
        prevalence: "13.3",
        prevSource: "Kenya STEPwise Survey 2023",
        prevYear: "2023",
        popDesc: "Adults aged 15–69 currently using any tobacco product, nationally representative.",
        interventionType: "policy",
        whoClass: "best-buy",
        interventions: "40% excise tax increase on all tobacco products",
        mechanism: "Price elasticity–driven reduction in tobacco consumption, leading to decreased incidence of smoking-attributable diseases.",
        paramChanged: "incidence",
        effectSize: "0.15",
        effectOnset: "2",
        effectDuration: "permanent",
        evidenceQuality: "high",
        disabilityWeight: "0.23",
        gbdCause: "Tobacco use — all attributable causes",
        vslySource: "oia-2024",
        lifeTableSource: "un-wpp-2024",
        evidenceRows: [
          { id: crypto.randomUUID(), title: "IARC Handbook Vol. 14 — Tax & Price Policies for Tobacco Control", type: "meta-analysis", url: "" },
          { id: crypto.randomUUID(), title: "Kenya STEPwise Survey 2023 — NCD Risk Factors", type: "survey", url: "" },
        ],
        startDate: "2026-07-01",
        endDate: "2029-06-30",
        horizon: "100",
        discountRate: "0",
        ageWeighting: "none",
        totalBudget: "4500000",
        currency: "usd",
        grantAmount: "3200000",
        budgetRows: [
          { id: crypto.randomUUID(), component: "Technical assistance", y1: "350000", y2: "250000", y3: "200000" },
          { id: crypto.randomUUID(), component: "Implementation & delivery", y1: "800000", y2: "900000", y3: "700000" },
          { id: crypto.randomUUID(), component: "Monitoring & verification", y1: "150000", y2: "400000", y3: "450000" },
        ],
        milestoneRows: [
          { id: crypto.randomUUID(), desc: "Tax bill gazetted & enacted", date: "2026-12-31", method: "Official gazette publication" },
          { id: crypto.randomUUID(), desc: "Baseline STEPS survey completed", date: "2027-06-30", method: "Survey report published" },
          { id: crypto.randomUUID(), desc: "Mid-term prevalence assessment", date: "2028-06-30", method: "Rapid phone survey (n ≥ 5 000)" },
        ],
        modelNotes: "Price elasticity of −0.4 for low-income settings. 2-year lag for onset of health benefits. Disease states: lung cancer, COPD, IHD, stroke.",
        oracleDataSources: "GBD 2021, UN WPP 2024, WHO GHO tobacco indicators, Kenya Revenue Authority excise data",
        indicatorRows: [
          { id: crypto.randomUUID(), name: "DALYs averted (cumulative)", level: "impact", baseline: "0", target: "125000" },
          { id: crypto.randomUUID(), name: "Smoking prevalence (%, 15–69)", level: "outcome", baseline: "13.3", target: "11.3" },
          { id: crypto.randomUUID(), name: "Tobacco tax revenue (USD, annual)", level: "output", baseline: "210000000", target: "294000000" },
        ],
        reportingFreq: "quarterly",
        verifier: "WHO Country Office Kenya / Independent M&E Unit",
      }),
  },
  {
    key: "bd-diabetes",
    label: "Bangladesh — Diabetes Screening",
    create: () =>
      baseMock({
        projectName: "Bangladesh Community Diabetes Screening & Management",
        projectId: "BD-DM-2026-002",
        org: "DGHS Bangladesh",
        country: "BD",
        region: "South Asia",
        funder: "wb",
        leadAgency: "who",
        description:
          "Scale-up of community health worker–led diabetes screening in rural Bangladesh, targeting early detection and management of type 2 diabetes to reduce complications and premature mortality.",
        healthArea: "diabetes",
        implTier: "t1",
        popSize: "170000000",
        popReached: "12000000",
        ageMin: "30",
        ageMax: "69",
        sexDisag: "both",
        prevalence: "14.4",
        prevSource: "Bangladesh NCD Risk Factor Survey 2022",
        prevYear: "2022",
        popDesc: "Adults aged 30–69 in rural sub-districts targeted for screening scale-up. Estimated 12 million at-risk individuals.",
        interventionType: "service",
        whoClass: "best-buy",
        interventions: "Community-based HbA1c screening + referral pathway + subsidised metformin",
        mechanism: "Early detection reduces progression to diabetic complications (retinopathy, nephropathy, cardiovascular events) via timely treatment initiation.",
        paramChanged: "mortality",
        effectSize: "0.20",
        effectOnset: "1",
        effectDuration: "timelimited",
        evidenceQuality: "moderate",
        disabilityWeight: "0.07",
        gbdCause: "Diabetes mellitus type 2",
        vslySource: "wb-vsl",
        lifeTableSource: "un-wpp-2024",
        evidenceRows: [
          { id: crypto.randomUUID(), title: "Lancet Diabetes — Community screening effectiveness in LMICs", type: "meta-analysis", url: "" },
          { id: crypto.randomUUID(), title: "Bangladesh NCD Risk Factor Survey 2022", type: "survey", url: "" },
        ],
        startDate: "2026-09-01",
        endDate: "2029-08-31",
        horizon: "50",
        discountRate: "3",
        ageWeighting: "none",
        totalBudget: "8200000",
        currency: "usd",
        grantAmount: "6500000",
        budgetRows: [
          { id: crypto.randomUUID(), component: "Technical assistance", y1: "500000", y2: "400000", y3: "300000" },
          { id: crypto.randomUUID(), component: "Implementation & delivery", y1: "1800000", y2: "2000000", y3: "1800000" },
          { id: crypto.randomUUID(), component: "Monitoring & verification", y1: "200000", y2: "500000", y3: "700000" },
        ],
        milestoneRows: [
          { id: crypto.randomUUID(), desc: "CHW training cohort 1 completed", date: "2027-01-31", method: "Training certification records" },
          { id: crypto.randomUUID(), desc: "500,000 screenings completed", date: "2027-12-31", method: "DHIS2 screening register" },
          { id: crypto.randomUUID(), desc: "Treatment retention ≥ 70% at 12 months", date: "2028-09-30", method: "Cohort follow-up audit" },
        ],
        modelNotes: "Treatment effect from UKPDS model adapted for South Asian populations. HbA1c threshold ≥ 6.5% for diagnosis. Complication rates from GBD 2021.",
        oracleDataSources: "GBD 2021, UN WPP 2024, Bangladesh DHIS2, IDF Diabetes Atlas 2023",
        indicatorRows: [
          { id: crypto.randomUUID(), name: "DALYs averted (cumulative)", level: "impact", baseline: "0", target: "85000" },
          { id: crypto.randomUUID(), name: "Diabetes detection rate (%)", level: "outcome", baseline: "35", target: "65" },
          { id: crypto.randomUUID(), name: "Screenings conducted", level: "output", baseline: "0", target: "2500000" },
        ],
        reportingFreq: "quarterly",
        verifier: "World Bank Independent Evaluation Group",
      }),
  },
  {
    key: "ng-malaria",
    label: "Nigeria — Malaria Net Distribution",
    create: () =>
      baseMock({
        projectName: "Nigeria Mass LLIN Distribution — North-West States",
        projectId: "NG-MAL-2026-003",
        org: "National Malaria Elimination Programme",
        country: "NG",
        region: "West Africa",
        funder: "gf",
        leadAgency: "unicef",
        description:
          "Mass distribution of 18 million long-lasting insecticidal nets (LLINs) across 7 North-West states to achieve universal coverage and reduce malaria-attributable child mortality.",
        healthArea: "malaria",
        implTier: "t1",
        popSize: "55000000",
        popReached: "45000000",
        ageMin: "0",
        ageMax: "69",
        sexDisag: "both",
        prevalence: "27.0",
        prevSource: "Nigeria Malaria Indicator Survey 2024",
        prevYear: "2024",
        popDesc: "Entire population of 7 North-West states. Priority: children under 5 and pregnant women. Estimated 45 million beneficiaries.",
        interventionType: "env",
        whoClass: "best-buy",
        interventions: "Mass LLIN distribution (1 net per 2 people) + behaviour change campaign",
        mechanism: "LLINs reduce human-vector contact, lowering Plasmodium falciparum transmission and clinical malaria incidence, especially in under-5s.",
        paramChanged: "incidence",
        effectSize: "0.50",
        effectOnset: "0",
        effectDuration: "timelimited",
        evidenceQuality: "high",
        disabilityWeight: "0.21",
        gbdCause: "Malaria — Plasmodium falciparum",
        vslySource: "wb-vsl",
        lifeTableSource: "un-wpp-2024",
        evidenceRows: [
          { id: crypto.randomUUID(), title: "Cochrane Review — ITNs for preventing malaria (Pryce et al. 2018)", type: "meta-analysis", url: "" },
          { id: crypto.randomUUID(), title: "Nigeria MIS 2024", type: "survey", url: "" },
          { id: crypto.randomUUID(), title: "GBD 2021 — Malaria cause-specific mortality", type: "lifetable", url: "" },
        ],
        startDate: "2026-06-01",
        endDate: "2029-05-31",
        horizon: "20",
        discountRate: "3",
        ageWeighting: "none",
        totalBudget: "52000000",
        currency: "usd",
        grantAmount: "45000000",
        budgetRows: [
          { id: crypto.randomUUID(), component: "Technical assistance", y1: "1200000", y2: "800000", y3: "500000" },
          { id: crypto.randomUUID(), component: "Implementation & delivery", y1: "18000000", y2: "12000000", y3: "8000000" },
          { id: crypto.randomUUID(), component: "Monitoring & verification", y1: "1000000", y2: "3500000", y3: "4000000" },
        ],
        milestoneRows: [
          { id: crypto.randomUUID(), desc: "18M LLINs procured & in-country", date: "2026-11-30", method: "Warehouse receipt & QA sampling" },
          { id: crypto.randomUUID(), desc: "Distribution completed in all 7 states", date: "2027-06-30", method: "Household registration tally sheets" },
          { id: crypto.randomUUID(), desc: "Post-distribution use survey (≥ 80% usage)", date: "2028-03-31", method: "Cross-sectional household survey" },
        ],
        modelNotes: "Efficacy decay: 50% → 30% over 3 years (pyrethroid resistance adjustment). Under-5 mortality multiplier ×2.5 applied. Seasonal transmission peak modelled.",
        oracleDataSources: "GBD 2021, UN WPP 2024, WHO World Malaria Report 2024, DHS Nigeria 2023",
        indicatorRows: [
          { id: crypto.randomUUID(), name: "Under-5 malaria deaths averted", level: "impact", baseline: "0", target: "12000" },
          { id: crypto.randomUUID(), name: "Malaria incidence per 1000 (NW states)", level: "outcome", baseline: "310", target: "155" },
          { id: crypto.randomUUID(), name: "LLINs distributed", level: "output", baseline: "0", target: "18000000" },
        ],
        reportingFreq: "quarterly",
        verifier: "Global Fund Local Fund Agent (LFA)",
      }),
  },
  {
    key: "in-cvd",
    label: "India — CVD Hypertension Programme",
    create: () =>
      baseMock({
        projectName: "India HEARTS Hypertension Control Programme — Maharashtra",
        projectId: "IN-CVD-2026-004",
        org: "Maharashtra Directorate of Health Services",
        country: "IN",
        region: "South Asia",
        funder: "gates",
        leadAgency: "who",
        description:
          "State-wide implementation of the WHO HEARTS technical package for cardiovascular risk management, focused on standardised hypertension treatment protocols across 5,000 primary health centres.",
        healthArea: "cvd",
        implTier: "t2",
        popSize: "126000000",
        popReached: "18000000",
        ageMin: "30",
        ageMax: "79",
        sexDisag: "separate",
        prevalence: "25.3",
        prevSource: "NFHS-6 Maharashtra State Report",
        prevYear: "2024",
        popDesc: "Adults aged 30–79 with diagnosed or undiagnosed hypertension in Maharashtra. Estimated 18 million hypertensive individuals based on 25.3% prevalence.",
        interventionType: "service",
        whoClass: "best-buy",
        interventions: "Standardised antihypertensive protocols (amlodipine + telmisartan) at PHC level + digital BP tracking",
        mechanism: "Improved blood pressure control reduces incidence of stroke, myocardial infarction, heart failure, and chronic kidney disease.",
        paramChanged: "mortality",
        effectSize: "0.25",
        effectOnset: "1",
        effectDuration: "permanent",
        evidenceQuality: "high",
        disabilityWeight: "0.15",
        gbdCause: "Cardiovascular diseases — hypertensive heart disease",
        vslySource: "country",
        lifeTableSource: "un-wpp-2024",
        evidenceRows: [
          { id: crypto.randomUUID(), title: "SPRINT Trial — Intensive vs Standard BP Control", type: "rct", url: "" },
          { id: crypto.randomUUID(), title: "Lancet Global Health — HEARTS implementation outcomes in LMICs", type: "observational", url: "" },
          { id: crypto.randomUUID(), title: "GBD 2021 — CVD cause-specific mortality India", type: "lifetable", url: "" },
        ],
        startDate: "2026-04-01",
        endDate: "2029-03-31",
        horizon: "100",
        discountRate: "3",
        ageWeighting: "none",
        totalBudget: "15000000",
        currency: "usd",
        grantAmount: "12000000",
        budgetRows: [
          { id: crypto.randomUUID(), component: "Technical assistance", y1: "1000000", y2: "800000", y3: "700000" },
          { id: crypto.randomUUID(), component: "Implementation & delivery", y1: "3500000", y2: "3800000", y3: "3200000" },
          { id: crypto.randomUUID(), component: "Monitoring & verification", y1: "400000", y2: "600000", y3: "1000000" },
        ],
        milestoneRows: [
          { id: crypto.randomUUID(), desc: "HEARTS protocol adopted by 1,000 PHCs", date: "2027-03-31", method: "HMIS facility reporting" },
          { id: crypto.randomUUID(), desc: "1 million patients enrolled in BP registry", date: "2027-12-31", method: "Digital registry dashboard" },
          { id: crypto.randomUUID(), desc: "BP control rate ≥ 50% among enrolled patients", date: "2028-12-31", method: "Clinical audit of BP records" },
        ],
        modelNotes: "Using CVD risk equations from Globorisk adapted for India. Treatment effect based on 10 mmHg systolic reduction. Medication adherence assumed at 65%.",
        oracleDataSources: "GBD 2021, UN WPP 2024, India NFHS-6, WHO HEARTS monitoring framework",
        indicatorRows: [
          { id: crypto.randomUUID(), name: "CVD deaths averted (cumulative)", level: "impact", baseline: "0", target: "35000" },
          { id: crypto.randomUUID(), name: "BP control rate (%, enrolled patients)", level: "outcome", baseline: "12", target: "50" },
          { id: crypto.randomUUID(), name: "Patients on standardised protocol", level: "output", baseline: "0", target: "5000000" },
        ],
        reportingFreq: "quarterly",
        verifier: "BMGF Independent Evaluation Partner / ICMR",
      }),
  },
];

export function createEmptyProject(): ProjectData {
  const now = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    status: "draft",
    createdAt: now,
    updatedAt: now,

    projectName: "",
    projectId: "",
    org: "",
    country: "",
    region: "",
    funder: "",
    leadAgency: "",
    description: "",
    healthArea: "",
    implTier: "",

    popSize: "",
    popReached: "",
    ageMin: "",
    ageMax: "",
    sexDisag: "both",
    prevalence: "",
    prevSource: "",
    prevYear: "",
    popDesc: "",

    interventionType: "",
    whoClass: "",
    interventions: "",
    mechanism: "",
    paramChanged: "",
    effectSize: "",
    effectOnset: "",
    effectDuration: "",

    evidenceQuality: "",
    disabilityWeight: "",
    gbdCause: "",
    vslySource: "oia-2024",
    lifeTableSource: "un-wpp-2024",
    evidenceRows: [
      { id: crypto.randomUUID(), title: "", type: "meta-analysis", url: "" },
    ],

    startDate: "",
    endDate: "",
    horizon: "100",
    discountRate: "0",
    ageWeighting: "none",

    totalBudget: "",
    currency: "usd",
    grantAmount: "",
    budgetRows: [
      { id: crypto.randomUUID(), component: "Technical assistance", y1: "", y2: "", y3: "" },
      { id: crypto.randomUUID(), component: "Implementation & delivery", y1: "", y2: "", y3: "" },
      { id: crypto.randomUUID(), component: "Monitoring & verification", y1: "", y2: "", y3: "" },
    ],

    milestoneRows: [
      { id: crypto.randomUUID(), desc: "", date: "", method: "" },
      { id: crypto.randomUUID(), desc: "", date: "", method: "" },
      { id: crypto.randomUUID(), desc: "", date: "", method: "" },
    ],

    modelNotes: "",
    oracleDataSources: "",

    indicatorRows: [
      { id: crypto.randomUUID(), name: "", level: "impact", baseline: "", target: "" },
      { id: crypto.randomUUID(), name: "", level: "output", baseline: "", target: "" },
    ],
    reportingFreq: "quarterly",
    verifier: "",
  };
}
