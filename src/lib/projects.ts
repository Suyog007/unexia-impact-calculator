import "server-only";
import { apiFetch } from "./api-client";
import {
  type ProjectData,
  type ProjectApiResponse,
  type ProjectListResponse,
  fromApiResponse,
} from "./types";

export async function getAllProjects(): Promise<ProjectData[]> {
  // Backend returns paginated response, extract projects array
  const response = await apiFetch<ProjectListResponse>("/projects?page_size=100", {
    method: "GET",
    tags: ["projects"],
  });
  return response.projects.map(fromApiResponse);
}

export async function getProject(id: string): Promise<ProjectData | null> {
  try {
    const response = await apiFetch<ProjectApiResponse>(`/projects/${id}`, {
      method: "GET",
      tags: ["projects", `project-${id}`],
    });
    return fromApiResponse(response);
  } catch {
    return null;
  }
}
