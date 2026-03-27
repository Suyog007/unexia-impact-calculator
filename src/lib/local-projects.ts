import type { ProjectData } from "./types";

const STORAGE_KEY = "unexia_projects";

function readAll(): ProjectData[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as ProjectData[]) : [];
  } catch {
    return [];
  }
}

function writeAll(projects: ProjectData[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
}

export function getAllLocalProjects(): ProjectData[] {
  return readAll().sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
  );
}

export function getLocalProject(id: string): ProjectData | null {
  return readAll().find((p) => p.id === id) ?? null;
}

export function saveLocalProject(data: ProjectData): ProjectData {
  const projects = readAll();
  const now = new Date().toISOString();
  const updated = { ...data, updatedAt: now };

  const idx = projects.findIndex((p) => p.id === data.id);
  if (idx >= 0) {
    projects[idx] = updated;
  } else {
    updated.createdAt = updated.createdAt || now;
    projects.push(updated);
  }

  writeAll(projects);
  return updated;
}

export function deleteLocalProject(id: string): boolean {
  const projects = readAll();
  const filtered = projects.filter((p) => p.id !== id);
  if (filtered.length === projects.length) return false;
  writeAll(filtered);
  return true;
}
