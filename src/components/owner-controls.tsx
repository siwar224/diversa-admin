"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { LogOut } from "lucide-react";
import { useEffect, useState } from "react";
import { adminGet, isSessionDenied } from "@/lib/api/admin";
import { ApiError, apiRequest } from "@/lib/api/client";

export function OwnerControls() {
  const client = useQueryClient();
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  const session = useQuery({
    queryKey: ["owner-session"],
    queryFn: ({ signal }) => adminGet("/api/v1/admin/session", { signal }),
    refetchInterval: 30_000,
    retry: false,
  });

  useEffect(() => {
    if (session.error instanceof ApiError && isSessionDenied(session.error)) {
      client.clear();
      window.location.replace("/connexion");
    }
  }, [client, session.error]);

  async function signOut() {
    setPending(true);
    setFailed(false);
    try {
      await apiRequest("/api/auth/sign-out", () => undefined, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "{}",
      });
      client.clear();
      window.location.replace("/connexion");
    } catch {
      setFailed(true);
      setPending(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      {failed && <span role="alert" className="form-error">Déconnexion impossible. Réessayez.</span>}
      <button type="button" className="button button-outline" onClick={signOut} disabled={pending}>
        <LogOut size={16} aria-hidden="true" />
        {pending ? "Déconnexion…" : "Déconnexion"}
      </button>
    </div>
  );
}
