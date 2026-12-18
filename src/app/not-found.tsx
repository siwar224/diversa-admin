import Link from "next/link";

export default function NotFound() {
  return (
    <main className="card state-card">
      <h1>Page introuvable</h1>
      <Link className="back-link" href="/">Retour au tableau de bord</Link>
    </main>
  );
}
