import { LockKeyhole } from "lucide-react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { Brand } from "@/components/admin-navigation";
import { LoginForm } from "@/components/login-form";

export const metadata = { title: "Connexion" };

const localAliases = new Set(["localhost:3001", "127.0.0.1:3001", "[::1]:3001"]);

export default async function LoginPage() {
  const host = (await headers()).get("host")?.toLowerCase();
  if (host && localAliases.has(host)) {
    redirect("http://admin.localhost:3001/connexion");
  }

  return (
    <main className="auth-page">
      <div className="auth-panel">
        <Brand />
        <section className="card auth-card" aria-labelledby="connexion">
          <div className="section-icon"><LockKeyhole size={22} aria-hidden="true" /></div>
          <h1 id="connexion">Connexion</h1>
          <p id="connexion-info" className="muted">
            Connectez-vous avec votre compte propriétaire.
          </p>
          <LoginForm />
        </section>
      </div>
    </main>
  );
}
