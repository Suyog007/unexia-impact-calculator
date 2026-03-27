"use server";

import { redirect } from "next/navigation";
import { updateTag } from "next/cache";
import { apiFetch } from "@/lib/api-client";
import {
  type ProjectData,
  type ProjectApiResponse,
  fromApiResponse,
  toApiRequest,
} from "@/lib/types";

export type ActionResult<T = void> =
  | { success: true; data: T }
  | { success: false; error: string };

type CreateProjectInput = Omit<ProjectData, "id" | "createdAt" | "updatedAt">;

export async function createProject(
  data: CreateProjectInput,
): Promise<ActionResult<ProjectData>> {
  try {
    const apiData = toApiRequest(data);
    const response = await apiFetch<ProjectApiResponse>("/projects", {
      method: "POST",
      body: JSON.stringify(apiData),
    });
    updateTag("projects");
    return { success: true, data: fromApiResponse(response) };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to create project",
    };
  }
}

export async function createProjectAndRedirect(
  data: CreateProjectInput,
  redirectTo: string,
): Promise<ActionResult<ProjectData>> {
  const result = await createProject(data);
  if (result.success) {
    redirect(redirectTo);
  }
  return result;
}

export async function updateProject(
  id: string,
  data: Partial<ProjectData>,
): Promise<ActionResult<ProjectData>> {
  try {
    const apiData = toApiRequest(data);
    const response = await apiFetch<ProjectApiResponse>(`/projects/${id}`, {
      method: "PATCH",
      body: JSON.stringify(apiData),
    });
    updateTag("projects");
    updateTag(`project-${id}`);
    return { success: true, data: fromApiResponse(response) };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to update project",
    };
  }
}

export async function updateProjectAndRedirect(
  id: string,
  data: Partial<ProjectData>,
  redirectTo: string,
): Promise<ActionResult<ProjectData>> {
  const result = await updateProject(id, data);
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
