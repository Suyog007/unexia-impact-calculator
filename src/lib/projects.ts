import "server-only";
import { apiFetch } from "./api-client";
import type { ProjectData } from "./types";

export async function getAllProjects(): Promise<ProjectData[]> {
  return apiFetch<ProjectData[]>("/projects", {
    method: "GET",
    tags: ["projects"],
  });
}

export async function getProject(id: string): Promise<ProjectData | null> {
  try {
    return await apiFetch<ProjectData>(`/projects/${id}`, {
      method: "GET",
      tags: ["projects", `project-${id}`],
    });
  } catch {
    return null;
  }
}
