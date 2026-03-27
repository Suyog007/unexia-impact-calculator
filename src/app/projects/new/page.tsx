"use client";

import { useMemo, useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ProjectProvider,
  useProjectStore,
} from "@/components/project-form/project-provider";
import { ProjectForm } from "@/components/project-form/project-form";
import { createEmptyProject, type ProjectData } from "@/lib/types";
import { createProject } from "@/app/actions/projects";

function NewProjectForm() {
  const getData = useProjectStore((s) => s.getData);
  const router = useRouter();
  const [saving, setSaving] = useState(false);

  const handleSave = useCallback(async () => {
    setSaving(true);
    try {
      const data = getData();
      const result = await createProject(data);
      if (result.success) {
        router.push("/");
      } else {
        console.error("Failed to save:", result.error);
        alert("Failed to save project: " + result.error);
      }
    } finally {
      setSaving(false);
    }
  }, [getData, router]);

  const handleSubmit = useCallback(async () => {
    setSaving(true);
    try {
      const data = getData();
      const result = await createProject(data);
      if (result.success) {
        router.push(`/projects/${result.data.id}`);
      } else {
        console.error("Failed to submit:", result.error);
        alert("Failed to submit project: " + result.error);
      }
    } finally {
      setSaving(false);
    }
  }, [getData, router]);

  return <ProjectForm onSave={handleSave} onSubmit={handleSubmit} />;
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
