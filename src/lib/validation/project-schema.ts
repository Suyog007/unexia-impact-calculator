import { z } from "zod";

const optionalString = z.string();
const requiredString = z.string().min(1, "Required");
const numericString = z.string().refine(
  (v) => v === "" || !isNaN(Number(v)),
  "Must be a number",
);
const requiredNumericString = z.string().min(1, "Required").refine(
  (v) => !isNaN(Number(v)),
  "Must be a number",
);

export const evidenceRowSchema = z.object({
  id: z.string(),
  title: optionalString,
  type: optionalString,
  url: optionalString,
});

export const budgetRowSchema = z.object({
  id: z.string(),
  component: optionalString,
  y1: numericString,
  y2: numericString,
  y3: numericString,
});

export const milestoneRowSchema = z.object({
  id: z.string(),
  desc: optionalString,
  date: optionalString,
  method: optionalString,
});

export const indicatorRowSchema = z.object({
  id: z.string(),
  name: optionalString,
  level: optionalString,
  baseline: optionalString,
  target: optionalString,
});

// Base schema without refinements (for .pick() usage)
export const projectBaseSchema = z.object({
  id: z.string(),
  status: z.enum(["draft", "submitted", "complete"]),
  createdAt: z.string(),
  updatedAt: z.string(),

  // S1: Project Identity
  projectName: requiredString,
  projectId: optionalString,
  org: optionalString,
  country: requiredString,
  region: optionalString,
  funder: optionalString,
  leadAgency: optionalString,
  description: optionalString,
  healthArea: optionalString,
  implTier: optionalString,

  // S2: Target Population
  popSize: requiredNumericString,
  popReached: requiredNumericString,
  ageMin: requiredNumericString,
  ageMax: requiredNumericString,
  sexDisag: optionalString,
  prevalence: requiredNumericString,
  prevSource: optionalString,
  prevYear: optionalString,
  popDesc: optionalString,

  // S3: Intervention
  interventionType: requiredString,
  whoClass: optionalString,
  interventions: optionalString,
  mechanism: optionalString,
  paramChanged: requiredString,
  effectSize: requiredNumericString,
  effectOnset: optionalString,
  effectDuration: optionalString,

  // S4: Evidence
  evidenceQuality: optionalString,
  disabilityWeight: numericString,
  gbdCause: optionalString,
  vslySource: optionalString,
  lifeTableSource: optionalString,
  evidenceRows: z.array(evidenceRowSchema),

  // S4b: Life Table Inputs
  incidenceRate: numericString,
  remissionRate: numericString,
  mortalityRelativeRisk: numericString,
  remissionApplicable: optionalString,
  ageSpecificRates: optionalString,
  rateChangeOverTime: optionalString,

  // S5: Timeline
  startDate: requiredString,
  endDate: requiredString,
  horizon: optionalString,
  discountRate: optionalString,
  ageWeighting: optionalString,

  // S6: Budget
  totalBudget: numericString,
  currency: optionalString,
  grantAmount: numericString,
  budgetRows: z.array(budgetRowSchema),

  // S7: Milestones
  milestoneRows: z.array(milestoneRowSchema),

  // S8: Model Parameters
  modelNotes: optionalString,
  oracleDataSources: optionalString,

  // S9: Indicators & MRV
  indicatorRows: z.array(indicatorRowSchema),
  reportingFreq: optionalString,
  verifier: optionalString,
});

// Full schema with cross-field validations
export const projectSchema = projectBaseSchema.refine(
  (data) => {
    const ageMin = parseInt(data.ageMin, 10);
    const ageMax = parseInt(data.ageMax, 10);
    if (!isNaN(ageMin) && !isNaN(ageMax)) {
      return ageMax >= ageMin;
    }
    return true;
  },
  {
    message: "ageMax must be greater than or equal to ageMin",
    path: ["ageMax"],
  }
);

export type ProjectSchemaType = z.infer<typeof projectSchema>;
