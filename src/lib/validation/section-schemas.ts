import { projectSchema } from "./project-schema";

export const sectionSchemas = {
  s1: projectSchema.pick({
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
  s2: projectSchema.pick({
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
  s3: projectSchema.pick({
    interventionType: true,
    whoClass: true,
    interventions: true,
    mechanism: true,
    paramChanged: true,
    effectSize: true,
    effectOnset: true,
    effectDuration: true,
  }),
  s4: projectSchema.pick({
    evidenceQuality: true,
    disabilityWeight: true,
    gbdCause: true,
    vslySource: true,
    lifeTableSource: true,
    evidenceRows: true,
  }),
  s5: projectSchema.pick({
    startDate: true,
    endDate: true,
    horizon: true,
    discountRate: true,
    ageWeighting: true,
  }),
  s6: projectSchema.pick({
    totalBudget: true,
    currency: true,
    grantAmount: true,
    budgetRows: true,
  }),
  s7: projectSchema.pick({
    milestoneRows: true,
  }),
  s8: projectSchema.pick({
    modelNotes: true,
    oracleDataSources: true,
  }),
  s9: projectSchema.pick({
    indicatorRows: true,
    reportingFreq: true,
    verifier: true,
  }),
} as const;

export type SectionId = keyof typeof sectionSchemas;
