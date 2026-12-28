export const API_URL = `${(import.meta.env.VITE_API_URL ?? "").replace(/\/$/, "")}/api`;

export class HttpError extends Error {
  status: number;

  constructor(status: number) {
    super(`HTTP ${status}`);
    this.status = status;
  }
}

export async function apiGet<T>(
  path: string,
  signal?: AbortSignal,
): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    credentials: "include",
    signal,
  });
  if (!res.ok) throw new HttpError(res.status);
  return res.json();
}

export async function apiPut<T = void>(
  path: string,
  body: unknown,
  signal?: AbortSignal,
): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    method: "PUT",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal,
  });
  if (!res.ok) throw new HttpError(res.status);
  if (res.status === 204) return undefined as T;
  return res.json();
}

export async function apiPost<T = void>(
  path: string,
  body: unknown,
): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new HttpError(res.status);
  if (res.status === 204) return undefined as T;
  return res.json();
}

async function apiSend(method: string, path: string, body?: unknown) {
  const res = await fetch(`${API_URL}${path}`, {
    method,
    credentials: "include",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new HttpError(res.status);
  return res.json();
}
export const apiPatch = (path: string, body: unknown) =>
  apiSend("PATCH", path, body);
export const apiDelete = (path: string) => apiSend("DELETE", path);
