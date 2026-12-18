import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import type { AdminResponse } from "./admin";
import { readApiOrigin } from "./config";

export const verifyOwner = cache(async () => {
  const incoming = await headers();
  const cookie = incoming.get("cookie");
  if (!cookie) redirect("/connexion");

  const requestHeaders = new Headers({ cookie, accept: "application/json" });
  const requestId = incoming.get("x-request-id");
  if (requestId) requestHeaders.set("x-request-id", requestId);

  let response: Response;
  try {
    response = await fetch(new URL("/api/v1/admin/session", readApiOrigin(process.env.API_INTERNAL_URL)), {
      headers: requestHeaders,
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(8000),
    });
  } catch {
    throw new Error("Le service d’authentification est momentanément indisponible.");
  }

  if (response.status === 401 || response.status === 403) redirect("/connexion");
  if (!response.ok) throw new Error("Le service d’authentification est momentanément indisponible.");

  const session: AdminResponse<"/api/v1/admin/session"> = await response.json();
  if (session.data?.isOwner !== true || !session.data.id) redirect("/connexion");
  return session.data;
});
