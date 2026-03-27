import { createStore } from "zustand";
import type {
  ProjectData,
  EvidenceRow,
  BudgetRow,
  MilestoneRow,
  IndicatorRow,
} from "@/lib/types";
import { projectBaseSchema } from "@/lib/validation/project-schema";
import { sectionSchemas, type SectionId } from "@/lib/validation/section-schemas";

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

export const TOTAL_STEPS = 9;

export interface ProjectStore {
  data: ProjectData;
  initialData: ProjectData;
  activeSection: string;
  errors: Partial<Record<keyof ProjectData, string>>;
  currentStep: number;
  completedSteps: Set<number>;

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

    reset: (data) => set({ data, initialData: data, errors: {}, currentStep: 1, completedSteps: new Set<number>() }),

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
