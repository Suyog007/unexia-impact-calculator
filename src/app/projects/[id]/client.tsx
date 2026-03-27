"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ProjectProvider,
  useProjectStore,
} from "@/components/project-form/project-provider";
import { ProjectForm } from "@/components/project-form/project-form";
import { updateProject } from "@/app/actions/projects";
import type { ProjectData } from "@/lib/types";

function ProjectContent({ projectId }: { projectId: string }) {
  const getData = useProjectStore((s) => s.getData);
  const router = useRouter();
  const [saving, setSaving] = useState(false);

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
      const result = await updateProject(projectId, data);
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

  return <ProjectForm onSave={handleSave} onSubmit={handleSubmit} projectId={projectId} />;
}

export function ProjectDetailClient({ project }: { project: ProjectData }) {
  return (
    <ProjectProvider initialData={project}>
      <ProjectContent projectId={project.id} />
    </ProjectProvider>
  );
}
