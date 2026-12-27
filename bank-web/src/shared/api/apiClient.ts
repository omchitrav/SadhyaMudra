export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "";

export class UnauthorizedError extends Error {
  constructor(message = "Session expired or unauthorized") {
    super(message);
    this.name = "UnauthorizedError";
  }
}

function readCookie(name: string): string | null {
  const prefix = `${name}=`;
  const match = document.cookie
    .split("; ")
    .find((entry) => entry.startsWith(prefix));
  return match ? decodeURIComponent(match.slice(prefix.length)) : null;
}

export async function ensureCsrfCookie(): Promise<void> {
  if (readCookie("XSRF-TOKEN")) return;
  await fetch(`${API_BASE_URL}/api/health`, {
    method: "GET",
    credentials: "include",
  });
}

export async function apiFetch(
  path: string,
  options: RequestInit = {},
): Promise<Response> {
  const headers = new Headers(options.headers);
  const method = (options.method ?? "GET").toUpperCase();

  // Forward CSRF token automatically if the backend sets an XSRF-TOKEN cookie.
  if (!["GET", "HEAD", "OPTIONS"].includes(method)) {
    const xsrfToken = readCookie("XSRF-TOKEN");
    if (xsrfToken && !headers.has("X-XSRF-TOKEN")) {
      headers.set("X-XSRF-TOKEN", xsrfToken);
    }
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
    credentials: "include",
  });

  if (response.status === 401) {
    throw new UnauthorizedError();
  }

  return response;
}
