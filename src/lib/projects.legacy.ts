import type { ProjectData } from "./types";

const STORAGE_KEY = "unexia_projects";

export function getAllProjects(): ProjectData[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const projects: ProjectData[] = JSON.parse(raw);
    return projects.sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );
  } catch {
    return [];
  }
}

export function getProject(id: string): ProjectData | null {
  const projects = getAllProjects();
  return projects.find((p) => p.id === id) ?? null;
}

export function saveProject(project: ProjectData): void {
  try {
    const projects = getAllProjects();
    const idx = projects.findIndex((p) => p.id === project.id);
    const updated = { ...project, updatedAt: new Date().toISOString() };
    if (idx >= 0) {
      projects[idx] = updated;
    } else {
      projects.push(updated);
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
  } catch {
    // localStorage unavailable (SSR or quota exceeded)
  }
}

export function deleteProject(id: string): void {
  try {
    const projects = getAllProjects().filter((p) => p.id !== id);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
  } catch {
    // localStorage unavailable
  }
}
