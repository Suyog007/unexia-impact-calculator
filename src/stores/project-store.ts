import { createStore } from "zustand";
import type {
  ProjectData,
  EvidenceRow,
  BudgetRow,
  MilestoneRow,
  IndicatorRow,
} from "@/lib/types";
import type { AIEstimatesResult, FieldEstimateUI } from "@/app/actions/ai-estimates";
import { projectBaseSchema } from "@/lib/validation/project-schema";
import { sectionSchemas, type SectionId } from "@/lib/validation/section-schemas";

export type FieldProvenance = 'ai_estimated' | 'user_override' | 'default';

type RowKey = "evidenceRows" | "budgetRows" | "milestoneRows" | "indicatorRows";

const REQUIRED_FIELDS: (keyof ProjectData)[] = [
  "projectName",
  "country",
  "popSize",
  "popReached",
  "ageMin",
  "ageMax",
  "prevalence",
  "interventionType",
  "paramChanged",
  "effectSize",
  "startDate",
  "endDate",
];

export const TOTAL_STEPS = 10;

export interface ProjectStore {
  data: ProjectData;
  initialData: ProjectData;
  activeSection: string;
  errors: Partial<Record<keyof ProjectData, string>>;
  currentStep: number;
  completedSteps: Set<number>;

  // AI estimates state
  aiEstimates: AIEstimatesResult | null;
  aiEstimatesLoading: boolean;
  aiEstimatesError: string | null;
  fieldProvenance: Partial<Record<keyof ProjectData, FieldProvenance>>;

  update: <K extends keyof ProjectData>(key: K, value: ProjectData[K]) => void;
  sel: (key: keyof ProjectData) => (v: string | null) => void;
  updateRow: (key: RowKey, rowId: string, field: string, value: string) => void;
  addRow: (key: RowKey) => void;
  removeRow: (key: RowKey, rowId: string) => void;
  setActiveSection: (id: string) => void;

  validateField: (key: keyof ProjectData) => boolean;
  validateSection: (sectionId: SectionId) => boolean;
  validateAll: () => boolean;
  clearError: (key: keyof ProjectData) => void;

  goToStep: (step: number) => void;
  nextStep: () => boolean;
  prevStep: () => void;

  // AI estimates methods
  setAIEstimates: (estimates: AIEstimatesResult) => void;
  setAIEstimatesLoading: (loading: boolean) => void;
  setAIEstimatesError: (error: string | null) => void;
  applyAIEstimates: () => void;
  updateWithProvenance: <K extends keyof ProjectData>(
    key: K,
    value: ProjectData[K],
    provenance: FieldProvenance
  ) => void;
  getFieldEstimate: (field: string) => FieldEstimateUI | null;

  reset: (data: ProjectData) => void;
  getData: () => ProjectData;
  getProgress: () => number;
  getStatusReady: () => boolean;
}

export type ProjectStoreApi = ReturnType<typeof createProjectStore>;

export function createProjectStore(initial: ProjectData) {
  return createStore<ProjectStore>((set, get) => ({
    data: initial,
    initialData: initial,
    activeSection: "s1",
    errors: {},
    currentStep: 1,
    completedSteps: new Set<number>(),

    // AI estimates initial state
    aiEstimates: null,
    aiEstimatesLoading: false,
    aiEstimatesError: null,
    fieldProvenance: {},

    update: (key, value) => {
      set((state) => ({
        data: { ...state.data, [key]: value },
        errors: { ...state.errors, [key]: undefined },
      }));
    },

    sel: (key) => (v) => {
      get().update(key, (v ?? "") as ProjectData[typeof key]);
    },

    updateRow: (key, rowId, field, value) => {
      set((state) => ({
        data: {
          ...state.data,
          [key]: (state.data[key] as Array<Record<string, string>>).map((r) =>
            r.id === rowId ? { ...r, [field]: value } : r,
          ),
        },
      }));
    },

    addRow: (key) => {
      set((state) => {
        let row: Record<string, string>;
        switch (key) {
          case "evidenceRows":
            row = { id: crypto.randomUUID(), title: "", type: "meta-analysis", url: "" } satisfies EvidenceRow;
            break;
          case "budgetRows":
            row = { id: crypto.randomUUID(), component: "", y1: "", y2: "", y3: "" } satisfies BudgetRow;
            break;
          case "milestoneRows":
            row = { id: crypto.randomUUID(), desc: "", date: "", method: "" } satisfies MilestoneRow;
            break;
          case "indicatorRows":
            row = { id: crypto.randomUUID(), name: "", level: "impact", baseline: "", target: "" } satisfies IndicatorRow;
            break;
        }
        return {
          data: {
            ...state.data,
            [key]: [...(state.data[key] as Array<Record<string, string>>), row],
          },
        };
      });
    },

    removeRow: (key, rowId) => {
      set((state) => ({
        data: {
          ...state.data,
          [key]: (state.data[key] as Array<Record<string, string>>).filter(
            (r) => r.id !== rowId,
          ),
        },
      }));
    },

    setActiveSection: (id) => set({ activeSection: id }),

    validateField: (key) => {
      const shape = projectBaseSchema.shape;
      const fieldSchema = shape[key as keyof typeof shape];
      if (!fieldSchema) return true;
      const result = fieldSchema.safeParse(get().data[key]);
      if (!result.success) {
        set((state) => ({
          errors: { ...state.errors, [key]: result.error.issues[0]?.message },
        }));
        return false;
      }
      set((state) => ({
        errors: { ...state.errors, [key]: undefined },
      }));
      return true;
    },

    validateSection: (sectionId) => {
      const schema = sectionSchemas[sectionId];
      if (!schema) return true;
      const result = schema.safeParse(get().data);
      if (!result.success) {
        const newErrors: Partial<Record<keyof ProjectData, string>> = {};
        for (const issue of result.error.issues) {
          const key = issue.path[0] as keyof ProjectData;
          if (key && !newErrors[key]) {
            newErrors[key] = issue.message;
          }
        }
        set((state) => ({
          errors: { ...state.errors, ...newErrors },
        }));
        return false;
      }
      return true;
    },

    validateAll: () => {
      const result = projectBaseSchema.safeParse(get().data);
      if (!result.success) {
        const newErrors: Partial<Record<keyof ProjectData, string>> = {};
        for (const issue of result.error.issues) {
          const key = issue.path[0] as keyof ProjectData;
          if (key && !newErrors[key]) {
            newErrors[key] = issue.message;
          }
        }
        set({ errors: newErrors });
        return false;
      }
      set({ errors: {} });
      return true;
    },

    clearError: (key) => {
      set((state) => ({
        errors: { ...state.errors, [key]: undefined },
      }));
    },

    goToStep: (step) => {
      if (step >= 1 && step <= TOTAL_STEPS) {
        set({ currentStep: step, activeSection: `s${step}` });
      }
    },

    nextStep: () => {
      const { currentStep } = get();
      const sectionId = `s${currentStep}` as SectionId;
      const valid = get().validateSection(sectionId);
      if (!valid) return false;
      const newCompleted = new Set(get().completedSteps);
      newCompleted.add(currentStep);
      const next = Math.min(currentStep + 1, TOTAL_STEPS);
      set({ completedSteps: newCompleted, currentStep: next, activeSection: `s${next}` });
      return true;
    },

    prevStep: () => {
      const prev = Math.max(get().currentStep - 1, 1);
      set({ currentStep: prev, activeSection: `s${prev}` });
    },

    // AI estimates methods
    setAIEstimates: (estimates) => {
      set({ aiEstimates: estimates, aiEstimatesError: null });
    },

    setAIEstimatesLoading: (loading) => {
      set({ aiEstimatesLoading: loading });
    },

    setAIEstimatesError: (error) => {
      set({ aiEstimatesError: error, aiEstimatesLoading: false });
    },

    applyAIEstimates: () => {
      const { aiEstimates, data, fieldProvenance } = get();
      if (!aiEstimates) return;

      const newData = { ...data };
      const newProvenance = { ...fieldProvenance };

      // Map AI estimate fields to ProjectData fields
      const fieldMapping: Record<string, keyof ProjectData> = {
        incidenceRate: 'incidenceRate',
        remissionRate: 'remissionRate',
        mortalityRelativeRisk: 'mortalityRelativeRisk',
        disabilityWeight: 'disabilityWeight',
        baselinePrevalence: 'prevalence',
      };

      for (const [aiField, projectField] of Object.entries(fieldMapping)) {
        const estimate = aiEstimates[aiField as keyof AIEstimatesResult] as FieldEstimateUI | undefined;
        if (!estimate || typeof estimate !== 'object' || !('value' in estimate)) continue;

        // Only apply if the field is empty or was AI-set before
        const currentValue = data[projectField];
        const currentProvenance = fieldProvenance[projectField];
        const isEmpty = currentValue === '' || currentValue === null || currentValue === undefined;
        const wasAISet = currentProvenance === 'ai_estimated';

        if (isEmpty || wasAISet) {
          (newData as Record<string, unknown>)[projectField] = String(estimate.value);
          newProvenance[projectField] = 'ai_estimated';
        }
      }

      set({ data: newData, fieldProvenance: newProvenance });
    },

    updateWithProvenance: (key, value, provenance) => {
      set((state) => ({
        data: { ...state.data, [key]: value },
        errors: { ...state.errors, [key]: undefined },
        fieldProvenance: { ...state.fieldProvenance, [key]: provenance },
      }));
    },

    getFieldEstimate: (field) => {
      const { aiEstimates } = get();
      if (!aiEstimates) return null;

      // Map ProjectData fields to AI estimate fields
      const reverseMapping: Record<string, keyof AIEstimatesResult> = {
        incidenceRate: 'incidenceRate',
        remissionRate: 'remissionRate',
        mortalityRelativeRisk: 'mortalityRelativeRisk',
        disabilityWeight: 'disabilityWeight',
        prevalence: 'baselinePrevalence',
      };

      const aiField = reverseMapping[field];
      if (!aiField) return null;

      const estimate = aiEstimates[aiField];
      if (typeof estimate === 'object' && estimate && 'value' in estimate) {
        return estimate as FieldEstimateUI;
      }
      return null;
    },

    reset: (data) => set({
      data,
      initialData: data,
      errors: {},
      currentStep: 1,
      completedSteps: new Set<number>(),
      aiEstimates: null,
      aiEstimatesLoading: false,
      aiEstimatesError: null,
      fieldProvenance: {},
    }),

    getData: () => get().data,

    getProgress: () => {
      const data = get().data;
      const filled = REQUIRED_FIELDS.filter(
        (k) => (data[k] as string).trim() !== "",
      ).length;
      return Math.round((filled / REQUIRED_FIELDS.length) * 100);
    },

    getStatusReady: () => get().getProgress() >= 80,
  }));
}
