"use client";

import { useCallback, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  ProjectProvider,
  useProjectStore,
} from "@/components/project-form/project-provider";
import { ProjectForm } from "@/components/project-form/project-form";
import { ReportView } from "@/components/report/report-view";
import { updateProject } from "@/app/actions/projects";
import { getLatestSimulation } from "@/app/actions/simulation";
import type { ProjectData } from "@/lib/types";
import type { SimulationResult } from "@/app/actions/simulation";

function ProjectContent({ projectId }: { projectId: string }) {
  const status = useProjectStore((s) => s.data.status);
  const getData = useProjectStore((s) => s.getData);
  const data = useProjectStore((s) => s.data);
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [simulation, setSimulation] = useState<SimulationResult | null>(null);

  const handleSave = useCallback(async () => {
    setSaving(true);
    try {
      const data = getData();
      const result = await updateProject(projectId, data);
      if (result.success) {
        router.push("/");
      } else {
        console.error("Failed to save:", result.error);
        alert("Failed to save project: " + result.error);
      }
    } finally {
      setSaving(false);
    }
  }, [getData, router, projectId]);

  const handleSubmit = useCallback(async () => {
    setSaving(true);
    try {
      const data = getData();
      const submitted = { ...data, status: "submitted" as const };
      const result = await updateProject(projectId, submitted);
      if (result.success) {
        router.push(`/projects/${projectId}`);
        router.refresh();
      } else {
        console.error("Failed to submit:", result.error);
        alert("Failed to submit project: " + result.error);
      }
    } finally {
      setSaving(false);
    }
  }, [getData, router, projectId]);

  // Fetch simulation data for submitted projects
  useEffect(() => {
    if (status === "submitted") {
      getLatestSimulation(projectId).then((result) => {
        if (result.success && result.data) {
          setSimulation(result.data);
        }
      });
    }
  }, [status, projectId]);

  // Show ReportView for submitted projects, ProjectForm for drafts
  if (status === "submitted") {
    return <ReportView project={data} simulation={simulation} />;
  }

  return <ProjectForm onSave={handleSave} onSubmit={handleSubmit} projectId={projectId} />;
}

export function ProjectDetailClient({ project }: { project: ProjectData }) {
  return (
    <ProjectProvider initialData={project}>
      <ProjectContent projectId={project.id} />
    </ProjectProvider>
  );
}
