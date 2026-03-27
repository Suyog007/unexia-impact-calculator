import { useProjectStore } from "@/components/project-form/project-provider";
import type { ProjectData } from "@/lib/types";

export function useProjectField<K extends keyof ProjectData>(key: K) {
  const value = useProjectStore((s) => s.data[key]);
  const error = useProjectStore((s) => s.errors[key]);
  const update = useProjectStore((s) => s.update);
  const validateField = useProjectStore((s) => s.validateField);

  return {
    value,
    error,
    onChange: (val: ProjectData[K]) => update(key, val),
    onBlur: () => validateField(key),
  };
}
