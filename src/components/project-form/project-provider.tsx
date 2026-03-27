"use client";

import { createContext, useContext, useState } from "react";
import { useStore } from "zustand";
import {
  createProjectStore,
  type ProjectStore,
  type ProjectStoreApi,
} from "@/stores/project-store";
import type { ProjectData } from "@/lib/types";

const ProjectStoreContext = createContext<ProjectStoreApi | null>(null);

export function ProjectProvider({
  initialData,
  children,
}: {
  initialData: ProjectData;
  children: React.ReactNode;
}) {
  const [store] = useState(() => createProjectStore(initialData));
  return (
    <ProjectStoreContext value={store}>
      {children}
    </ProjectStoreContext>
  );
}

export function useProjectStore<T>(selector: (state: ProjectStore) => T): T {
  const store = useContext(ProjectStoreContext);
  if (!store) {
    throw new Error("useProjectStore must be used within ProjectProvider");
  }
  return useStore(store, selector);
}
