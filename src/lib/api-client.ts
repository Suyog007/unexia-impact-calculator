import "server-only";
import { ApiError } from "./errors";

const BASE_URL = process.env.BACKEND_API_URL ?? "http://localhost:8000";

function getAuthHeaders(): Record<string, string> {
  const key = process.env.BACKEND_API_KEY;
  if (key) {
    return { Authorization: `Bearer ${key}` };
  }
  return {};
}

export async function apiFetch<T>(
  path: string,
  options?: RequestInit & { tags?: string[] },
): Promise<T> {
  const { tags, ...init } = options ?? {};

  const res = await fetch(`${BASE_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeaders(),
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
      message = body.message ?? message;
    } catch {
      // response body is not JSON — keep defaults
    }
    throw new ApiError(res.status, code, message);
  }

  // 204 No Content — nothing to parse
  if (res.status === 204) return undefined as T;

  return res.json() as Promise<T>;
}
