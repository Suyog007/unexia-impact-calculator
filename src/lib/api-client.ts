import "server-only";
import { ApiError } from "./errors";

function getBaseUrl(): string {
  // For server-side requests, we need an absolute URL
  // Try to get from environment variable first
  if (process.env.NEXT_PUBLIC_API_URL) {
    return process.env.NEXT_PUBLIC_API_URL;
  }

  // In production on Vercel, use VERCEL_URL
  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL}`;
  }

  // For local development
  return "http://localhost:3000";
}

export async function apiFetch<T>(
  path: string,
  options?: RequestInit & { tags?: string[] },
): Promise<T> {
  const { tags, ...init } = options ?? {};

  // Map old backend paths to new API routes
  let apiPath = path;
  if (path.startsWith("/projects") || path.startsWith("/simulation")) {
    apiPath = `/api${path}`;
  } else if (path.startsWith("/api/v1")) {
    apiPath = path.replace("/api/v1", "/api");
  }

  const baseUrl = getBaseUrl();
  const res = await fetch(`${baseUrl}${apiPath}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...init.headers,
    },
    ...(tags ? { next: { tags } } : {}),
  });

  if (!res.ok) {
    let code = "UNKNOWN";
    let message = res.statusText;
    try {
      const body = await res.json();
      code = body.code ?? code;
      message = body.message ?? body.error ?? message;
    } catch {
      // response body is not JSON — keep defaults
    }
    throw new ApiError(res.status, code, message);
  }

  // 204 No Content — nothing to parse
  if (res.status === 204) return undefined as T;

  return res.json() as Promise<T>;
}
