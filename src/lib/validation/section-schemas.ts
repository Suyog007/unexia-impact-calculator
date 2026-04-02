import { projectBaseSchema } from "./project-schema";

export const sectionSchemas = {
  s1: projectBaseSchema.pick({
    projectName: true,
    projectId: true,
    org: true,
    country: true,
    region: true,
    funder: true,
    leadAgency: true,
    description: true,
    healthArea: true,
    implTier: true,
  }),
  s2: projectBaseSchema.pick({
    popSize: true,
    popReached: true,
    ageMin: true,
    ageMax: true,
    sexDisag: true,
    prevalence: true,
    prevSource: true,
    prevYear: true,
    popDesc: true,
  }),
  s3: projectBaseSchema.pick({
    interventionType: true,
    whoClass: true,
    interventions: true,
    mechanism: true,
    paramChanged: true,
    effectSize: true,
    effectOnset: true,
    effectDuration: true,
  }),
  s4: projectBaseSchema.pick({
    evidenceQuality: true,
    disabilityWeight: true,
    gbdCause: true,
    vslySource: true,
    lifeTableSource: true,
    evidenceRows: true,
  }),
  s4b: projectBaseSchema.pick({
    incidenceRate: true,
    remissionRate: true,
    mortalityRelativeRisk: true,
    remissionApplicable: true,
    ageSpecificRates: true,
    rateChangeOverTime: true,
  }),
  s5: projectBaseSchema.pick({
    startDate: true,
    endDate: true,
    horizon: true,
    discountRate: true,
    ageWeighting: true,
  }),
  s6: projectBaseSchema.pick({
    totalBudget: true,
    currency: true,
    grantAmount: true,
    budgetRows: true,
  }),
  s7: projectBaseSchema.pick({
    milestoneRows: true,
  }),
  s8: projectBaseSchema.pick({
    modelNotes: true,
    oracleDataSources: true,
  }),
  s9: projectBaseSchema.pick({
    indicatorRows: true,
    reportingFreq: true,
    verifier: true,
  }),
} as const;

export type SectionId = keyof typeof sectionSchemas;
