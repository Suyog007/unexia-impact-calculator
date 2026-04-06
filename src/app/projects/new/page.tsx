"use client";

import { useMemo, useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ProjectProvider,
  useProjectStore,
} from "@/components/project-form/project-provider";
import { ProjectForm } from "@/components/project-form/project-form";
import { createEmptyProject, type ProjectData } from "@/lib/types";
import { createProject, updateProject } from "@/app/actions/projects";

function NewProjectForm() {
  const getData = useProjectStore((s) => s.getData);
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  // Track the created project ID - use state so component re-renders with new ID
  const [createdProjectId, setCreatedProjectId] = useState<string | null>(null);

  // Save without navigating - creates project if not exists, updates if exists
  // Returns the project ID for use by simulation
  const handleSaveQuiet = useCallback(async (): Promise<{ projectId: string }> => {
    const data = getData();

    if (createdProjectId) {
      // Project already created, update it
      const result = await updateProject(createdProjectId, data);
      if (!result.success) {
        throw new Error(result.error);
      }
      return { projectId: createdProjectId };
    } else {
      // First save - create the project
      const result = await createProject(data);
      if (!result.success) {
        throw new Error(result.error);
      }
      // Store the created project ID for future updates
      setCreatedProjectId(result.data.id);
      return { projectId: result.data.id };
    }
  }, [getData, createdProjectId]);

  const handleSave = useCallback(async () => {
    setSaving(true);
    try {
      await handleSaveQuiet();
      router.push("/");
    } catch (err) {
      console.error("Failed to save:", err);
      alert("Failed to save project: " + (err instanceof Error ? err.message : "Unknown error"));
    } finally {
      setSaving(false);
    }
  }, [handleSaveQuiet, router]);

  const handleSubmit = useCallback(async () => {
    setSaving(true);
    try {
      const data = getData();
      const submitted = { ...data, status: "submitted" as const };

      let projectId: string;
      if (createdProjectId) {
        // Project exists, update with submitted status
        const result = await updateProject(createdProjectId, submitted);
        if (!result.success) {
          throw new Error(result.error);
        }
        projectId = createdProjectId;
      } else {
        // Create new project with submitted status
        const result = await createProject(submitted);
        if (!result.success) {
          throw new Error(result.error);
        }
        projectId = result.data.id;
        setCreatedProjectId(projectId);
      }

      // Navigate to the project report view
      // Use window.location for a full page reload to ensure fresh data
      window.location.href = `/projects/${projectId}`;
    } catch (err) {
      console.error("Failed to submit:", err);
      alert("Failed to submit project: " + (err instanceof Error ? err.message : "Unknown error"));
    } finally {
      setSaving(false);
    }
  }, [getData, createdProjectId]);

  return <ProjectForm onSave={handleSave} onSaveQuiet={handleSaveQuiet} onSubmit={handleSubmit} projectId={createdProjectId || undefined} />;
}

export default function NewProjectPage() {
  const emptyProject = useMemo(() => {
    const now = new Date().toISOString();
    return {
      ...createEmptyProject(),
      id: crypto.randomUUID(),
      createdAt: now,
      updatedAt: now,
    } as ProjectData;
  }, []);

  return (
    <ProjectProvider initialData={emptyProject}>
      <NewProjectForm />
    </ProjectProvider>
  );
}
