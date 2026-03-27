"use client";

import { useMemo, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  ProjectProvider,
  useProjectStore,
} from "@/components/project-form/project-provider";
import { ProjectForm } from "@/components/project-form/project-form";
import { createEmptyProject } from "@/lib/types";
import { saveLocalProject } from "@/lib/local-projects";

function NewProjectForm() {
  const getData = useProjectStore((s) => s.getData);
  const router = useRouter();

  const handleSave = useCallback(() => {
    const data = getData();
    saveLocalProject({ ...data, status: "draft" });
    router.push("/");
  }, [getData, router]);

  const handleSubmit = useCallback(() => {
    const data = getData();
    saveLocalProject({ ...data, status: "submitted" });
    router.push(`/projects/${data.id}`);
  }, [getData, router]);

  return <ProjectForm onSave={handleSave} onSubmit={handleSubmit} />;
}

export default function NewProjectPage() {
  const emptyProject = useMemo(() => createEmptyProject(), []);

  return (
    <ProjectProvider initialData={emptyProject}>
      <NewProjectForm />
    </ProjectProvider>
  );
}
