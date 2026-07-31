const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api";

interface ApiOptions extends RequestInit {
  auth?: boolean;
}

async function refreshAccessToken(): Promise<string | null> {
  const refresh = localStorage.getItem("refresh_token");
  if (!refresh) return null;

  const res = await fetch(`${API_BASE_URL}/auth/refresh/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refresh }),
  });

  if (!res.ok) {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    return null;
  }

  const data = await res.json();
  localStorage.setItem("access_token", data.access);
  return data.access;
}

export async function apiFetch(path: string, options: ApiOptions = {}) {
  const { auth = true, headers, ...rest } = options;
  const finalHeaders: Record<string, string> = {
    "Content-Type": "application/json",
    ...(headers as Record<string, string>),
  };

  if (auth) {
    const token = localStorage.getItem("access_token");
    if (token) finalHeaders["Authorization"] = `Bearer ${token}`;
  }

  let res = await fetch(`${API_BASE_URL}${path}`, { ...rest, headers: finalHeaders });

  // Access token expired — try refresh once, then retry the original request
  if (res.status === 401 && auth) {
    const newToken = await refreshAccessToken();
    if (newToken) {
      finalHeaders["Authorization"] = `Bearer ${newToken}`;
      res = await fetch(`${API_BASE_URL}${path}`, { ...rest, headers: finalHeaders });
    }
  }

  if (!res.ok) {
    const errorBody = await res.json().catch(() => ({}));
    throw new ApiError(res.status, errorBody);
  }

  if (res.status === 204) return null;
  return res.json();
}

export class ApiError extends Error {
  status: number;
  body: any;

  constructor(status: number, body: any) {
    super(body?.detail || "API request failed");
    this.status = status;
    this.body = body;
  }
}

// Convenience helpers
export const api = {
  get: (path: string, options?: ApiOptions) => apiFetch(path, { ...options, method: "GET" }),
  post: (path: string, data?: unknown, options?: ApiOptions) =>
    apiFetch(path, { ...options, method: "POST", body: JSON.stringify(data) }),
  patch: (path: string, data?: unknown, options?: ApiOptions) =>
    apiFetch(path, { ...options, method: "PATCH", body: JSON.stringify(data) }),
  put: (path: string, data?: unknown, options?: ApiOptions) =>
    apiFetch(path, { ...options, method: "PUT", body: JSON.stringify(data) }),
  delete: (path: string, options?: ApiOptions) => apiFetch(path, { ...options, method: "DELETE" }),
};