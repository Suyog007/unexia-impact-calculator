"use client";

import { useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  ProjectProvider,
  useProjectStore,
} from "@/components/project-form/project-provider";
import { ProjectForm } from "@/components/project-form/project-form";
import { ReportView } from "@/components/report/report-view";
import { saveLocalProject } from "@/lib/local-projects";
import type { ProjectData } from "@/lib/types";

function ProjectContent() {
  const status = useProjectStore((s) => s.data.status);
  const getData = useProjectStore((s) => s.getData);
  const reset = useProjectStore((s) => s.reset);
  const data = useProjectStore((s) => s.data);
  const router = useRouter();

  const handleSave = useCallback(() => {
    const current = getData();
    saveLocalProject({ ...current, status: "draft" });
    router.push("/");
  }, [getData, router]);

  const handleSubmit = useCallback(() => {
    const current = getData();
    const submitted = { ...current, status: "submitted" as const };
    const saved = saveLocalProject(submitted);
    reset(saved);
  }, [getData, reset]);

  if (status === "draft") {
    return <ProjectForm onSave={handleSave} onSubmit={handleSubmit} />;
  }

  return <ReportView project={data} />;
}

export function ProjectDetailClient({ project }: { project: ProjectData }) {
  return (
    <ProjectProvider initialData={project}>
      <ProjectContent />
    </ProjectProvider>
  );
}
