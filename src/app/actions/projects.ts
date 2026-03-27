"use server";

import { redirect } from "next/navigation";
import { updateTag } from "next/cache";
import { apiFetch } from "@/lib/api-client";
import type { ProjectData } from "@/lib/types";

export type ActionResult<T = void> =
  | { success: true; data: T }
  | { success: false; error: string };

export async function createProject(
  data: ProjectData,
): Promise<ActionResult<ProjectData>> {
  try {
    const created = await apiFetch<ProjectData>("/projects", {
      method: "POST",
      body: JSON.stringify(data),
    });
    updateTag("projects");
    return { success: true, data: created };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to create project",
    };
  }
}

export async function createProjectAndRedirect(
  data: ProjectData,
  redirectTo: string,
): Promise<ActionResult> {
  const result = await createProject(data);
  if (result.success) {
    redirect(redirectTo);
  }
  return result;
}

export async function updateProject(
  data: ProjectData,
): Promise<ActionResult<ProjectData>> {
  try {
    const updated = await apiFetch<ProjectData>(`/projects/${data.id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
    updateTag("projects");
    updateTag(`project-${data.id}`);
    return { success: true, data: updated };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to update project",
    };
  }
}

export async function updateProjectAndRedirect(
  data: ProjectData,
  redirectTo: string,
): Promise<ActionResult> {
  const result = await updateProject(data);
  if (result.success) {
    redirect(redirectTo);
  }
  return result;
}

export async function deleteProject(id: string): Promise<ActionResult> {
  try {
    await apiFetch(`/projects/${id}`, { method: "DELETE" });
    updateTag("projects");
    return { success: true, data: undefined };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to delete project",
    };
  }
}
