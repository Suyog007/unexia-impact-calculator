import "server-only";
import { ApiError } from "./errors";

// Use local API routes - no external backend needed
const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "";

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

  const res = await fetch(`${BASE_URL}${apiPath}`, {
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
