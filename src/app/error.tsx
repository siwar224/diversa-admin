"use client";

import Link from "next/link";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div className="card state-card">
      <h1>Impossible de charger la page</h1>
      <p className="muted" role="alert">Une erreur est survenue.</p>
      <button className="button button-primary" type="button" onClick={reset}>Réessayer</button>
      <Link className="back-link" href="/">Retour au tableau de bord</Link>
    </div>
  );
}
