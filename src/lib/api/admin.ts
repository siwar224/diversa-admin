import type { paths } from "./generated";
import { apiRequest, type ApiError } from "./client";
import type { ApiPath } from "./paths";

type AdminPath = Extract<keyof paths, `/api/v1/admin/${string}`>;
type Method = "get" | "post" | "patch" | "delete";
type PathsFor<M extends Method> = {
  [P in AdminPath]: Exclude<paths[P][M], undefined> extends never ? never : P;
}[AdminPath];

type Operation<P extends AdminPath, M extends Method> = NonNullable<paths[P][M]>;
type Json<Content> = Content extends { content: { "application/json": infer Value } } ? Value : never;
type ResponseOf<T> = T extends { responses: infer Responses }
  ? Json<Responses[Extract<keyof Responses, 200 | 201>]> : never;

export type AdminResponse<P extends PathsFor<M>, M extends Method = "get"> = ResponseOf<Operation<P, M>>;
export type AdminBody<P extends PathsFor<M>, M extends "post" | "patch"> =
  Operation<P, M> extends { requestBody: infer Body } ? Json<Body> : never;

export type ListMeta = { page: number; limit: number; total: number };
export type Filters = Record<string, string>;

function endpoint(path: AdminPath, id?: string): ApiPath {
  if (path.includes("{id}") && !id) throw new TypeError("An admin resource ID is required.");
  return id ? path.replace("{id}", encodeURIComponent(id)) as ApiPath : path;
}

export function adminGet<P extends PathsFor<"get">>(
  path: P,
  options: { id?: string; filters?: Filters; signal?: AbortSignal } = {},
): Promise<AdminResponse<P>> {
  const { id, filters = {}, signal } = options;
  const query = new URLSearchParams(Object.entries(filters).filter(([, value]) => value !== ""));
  return apiRequest(endpoint(path, id), (response) => response.json(), { query, signal });
}

export function adminWrite<M extends "post" | "patch", P extends PathsFor<M>>(
  method: M,
  path: P,
  body: AdminBody<P, M>,
  id?: string,
): Promise<AdminResponse<P, M>> {
  return apiRequest(endpoint(path, id), (response) => response.json(), {
    method: method.toUpperCase(),
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

export function adminDelete<P extends PathsFor<"delete">>(path: P, id: string) {
  return apiRequest(endpoint(path, id), () => undefined, { method: "DELETE" });
}

export function uploadMedia(file: File): Promise<AdminResponse<"/api/v1/admin/media", "post">> {
  const body = new FormData();
  body.set("file", file);
  return apiRequest("/api/v1/admin/media", (response) => response.json(), { method: "POST", body });
}

export function mediaUrl(id: string): string {
  return endpoint("/api/v1/admin/media/{id}", id);
}

export function isSessionDenied(error: ApiError) {
  return error.status === 401 || error.status === 403;
}
