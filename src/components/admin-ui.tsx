"use client";

import { useQueryClient, type UseQueryResult } from "@tanstack/react-query";
import type { FormEvent, ReactNode } from "react";
import type { Filters, ListMeta } from "@/lib/api/admin";
import { ApiError } from "@/lib/api/client";

const errors: Record<string, string> = {
  INVALID_INPUT: "Vérifiez les champs saisis.",
  UNAUTHORIZED: "Votre session a expiré.",
  FORBIDDEN: "Cette opération est refusée.",
  NOT_FOUND: "Cet élément est introuvable.",
  CONFLICT: "L’opération entre en conflit avec les données actuelles.",
  OUT_OF_STOCK: "Le stock disponible est insuffisant.",
  TOO_LARGE: "Le fichier dépasse la taille autorisée.",
  UNSUPPORTED_MEDIA: "Ce format de fichier est incompatible.",
  RATE_LIMITED: "Trop de requêtes. Réessayez dans un instant.",
};

const details: Record<string, string> = {
  "Check slug, SKU, variant options or operation key for duplicates":
    "Le slug, le SKU ou les options de la variante sont déjà utilisés.",
  "A related record is in use or has changed. Refresh and retry.":
    "Une donnée liée est utilisée ou a changé. Actualisez la page.",
  "Choose an active category": "Sélectionnez une catégorie active.",
  "Active variants must share option names": "Utilisez les mêmes noms d’options pour les variantes actives.",
  "Complete product details and activate at least one variant": "Complétez la fiche et activez au moins une variante.",
  "Attach a managed product image before publishing": "Ajoutez une image au produit avant de le publier.",
  "Deactivate the category or move its products first": "Désactivez la catégorie ou déplacez d’abord ses produits.",
  "Adjustment exceeds available stock or capacity": "Cette variation dépasse le stock disponible ou la capacité autorisée.",
  "Media asset is still attached": "Ce fichier est encore utilisé. Retirez-le de ses fiches avant de le supprimer.",
  "This status transition is not permitted": "Le changement de statut demandé est indisponible pour cette commande.",
  "Order status has changed. Refresh the order.": "Le statut a changé. Consultez les actions proposées.",
  "Start date must be on or before end date": "Sélectionnez une date de début antérieure ou égale à la date de fin.",
  "Dashboard supports up to 366 days": "Sélectionnez une période de 366 jours au maximum.",
  "Empty, duplicate or reserved option": "Vérifiez que les noms des options sont valides et distincts.",
};

const fieldNames: Record<string, string> = {
  name: "Nom", slug: "Identifiant URL", description: "Description", categoryId: "Catégorie",
  sku: "SKU", priceMillimes: "Prix", attributes: "Options", sortOrder: "Ordre",
  delta: "Variation du stock", reason: "Motif", from: "Date de début", to: "Date de fin",
  mediaAssetId: "Image", altText: "Texte alternatif", status: "Statut",
};

export function Notice({ error, success }: { error?: unknown; success?: string }) {
  if (!error && !success) return null;
  if (!error) return <p className="form-success" role="status">{success}</p>;
  const api = error instanceof ApiError ? error : undefined;
  const message = (api?.detail && details[api.detail]) || (api?.code && errors[api.code])
    || "L’opération a échoué. Réessayez dans un instant.";
  const invalidFields = api?.fields.map(({ field }) => {
    const parts = field.split(".");
    return fieldNames[parts[parts.length - 1]] ?? fieldNames[parts[0]];
  }).filter(Boolean);
  return (
    <div className="form-error" role="alert">
      <p>{message}</p>
      {!!invalidFields?.length && <p>Champs à vérifier · {[...new Set(invalidFields)].join(", ")}</p>}
      {api?.requestId && <p className="text-xs">Référence {api.requestId}</p>}
    </div>
  );
}

export function PageHeading({ title, detail, action }: { title: string; detail?: string; action?: ReactNode }) {
  return (
    <header className="management-heading">
      <div><h1>{title}</h1>{detail && <p className="muted mt-2">{detail}</p>}</div>
      {action}
    </header>
  );
}

export function Panel({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section className="card management-card">
      {title && <h2 className="mb-4">{title}</h2>}
      {children}
    </section>
  );
}

export function QueryView<T>({ query, children }: { query: UseQueryResult<T>; children: (data: T) => ReactNode }) {
  if (query.isPending) return <p className="card management-card" role="status">Chargement…</p>;
  if (query.isError && query.data === undefined) {
    return <Panel><Notice error={query.error} /><button className="button button-outline mt-3"
      type="button" onClick={() => void query.refetch()}>Réessayer</button></Panel>;
  }
  return query.data === undefined ? null : (
    <>
      {query.isError && <Notice error={query.error} />}
      {children(query.data)}
    </>
  );
}

export function Table({ label, headings, children }: { label: string; headings: string[]; children: ReactNode }) {
  return (
    <div className="table-wrap" role="region" aria-label={label} tabIndex={0}>
      <table>
        <thead><tr>{headings.map((heading) => <th scope="col" key={heading}>{heading}</th>)}</tr></thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

export function Empty({ children = "Aucun résultat." }: { children?: ReactNode }) {
  return <p className="muted py-5 text-center">{children}</p>;
}

export function Pagination({ meta, onPage }: { meta: ListMeta; onPage: (page: number) => void }) {
  const pages = Math.max(1, Math.ceil(meta.total / meta.limit));
  return (
    <nav aria-label="Pagination" className="pagination">
      <button type="button" className="button button-outline" disabled={meta.page <= 1}
        onClick={() => onPage(meta.page - 1)}>Précédent</button>
      <span className="muted">Page {meta.page} sur {pages}</span>
      <button type="button" className="button button-outline" disabled={meta.page >= pages}
        onClick={() => onPage(meta.page + 1)}>Suivant</button>
    </nav>
  );
}

export function DateFields() {
  return (
    <>
      <label>Du (UTC)<input type="date" name="from" /></label>
      <label>Au (UTC)<input type="date" name="to" /></label>
    </>
  );
}

export function FilterBar({ children, onApply }: { children: ReactNode; onApply: (values: Filters) => void }) {
  function apply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values: Filters = {};
    for (const [key, value] of new FormData(event.currentTarget)) {
      if (typeof value === "string") values[key] = value.trim();
    }
    onApply(values);
  }
  return (
    <form className="card management-card filter-bar" onSubmit={apply}>
      {children}
      <button type="submit" className="button button-primary">Filtrer</button>
      <button type="reset" className="button button-outline" onClick={() => onApply({})}>Effacer</button>
    </form>
  );
}

export function useRefreshAdmin() {
  const cache = useQueryClient();
  return () => cache.invalidateQueries({ queryKey: ["admin"] });
}
