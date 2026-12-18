import { apiBasePaths, type ApiPath } from "./paths";

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly requestId: string | null,
    public readonly code?: string,
    public readonly detail?: string,
    public readonly fields: { field: string; code: string }[] = [],
  ) {
    super(`API request failed (HTTP ${status})`);
    this.name = "ApiError";
  }
}

type ApiRequestOptions = Omit<RequestInit, "cache" | "credentials" | "mode" | "redirect"> & {
  query?: URLSearchParams;
};

export async function apiRequest<Result>(
  path: ApiPath,
  decode: (response: Response) => Result | Promise<Result>,
  { query, ...options }: ApiRequestOptions = {},
): Promise<Result> {
  const url = new URL(path, window.location.origin);
  const allowed = Object.values(apiBasePaths).some(
    (basePath) => url.pathname === basePath || url.pathname.startsWith(`${basePath}/`),
  );

  if (!allowed || url.origin !== window.location.origin || url.hash) {
    throw new TypeError("Expected a same-origin admin or auth API path.");
  }

  if (query) {
    for (const [key, value] of query) url.searchParams.append(key, value);
  }

  const response = await fetch(url, {
    ...options,
    cache: "no-store",
    credentials: "same-origin",
    mode: "same-origin",
    redirect: "error",
  });

  if (!response.ok) {
    const body: { error?: { code?: string; message?: string; fieldErrors?: { field: string; code: string }[] } } | null =
      await response.json().catch(() => null);
    const fields = body?.error?.fieldErrors;
    throw new ApiError(response.status, response.headers.get("x-request-id"),
      body?.error?.code, body?.error?.message, Array.isArray(fields) ? fields : []);
  }

  return decode(response);
}
