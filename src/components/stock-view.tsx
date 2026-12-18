"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import { Empty, FilterBar, Notice, PageHeading, Pagination, Panel, QueryView, Table, useRefreshAdmin } from "@/components/admin-ui";
import { adminGet, adminWrite, type Filters } from "@/lib/api/admin";
import { dateTime, formText, label, money } from "@/lib/admin-format";

export function StockView() {
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState<Filters>({});
  const query = useQuery({
    queryKey: ["admin", "stock", filters, page],
    queryFn: ({ signal }) => adminGet("/api/v1/admin/variants", { filters: { ...filters, page: String(page) }, signal }),
  });

  return (
    <div className="management-stack">
      <PageHeading title="Stocks" detail="Consultez le stock disponible et ajustez les variantes par SKU." />
      <FilterBar onApply={(value) => { setFilters(value); setPage(1); }}>
        <label>SKU ou produit<input name="q" type="search" maxLength={100} /></label>
        <label>État du stock<select name="lowStock"><option value="">Tous</option>
          <option value="true">Stock bas</option><option value="false">Au-dessus du seuil</option></select></label>
        <label>Variante<select name="active"><option value="">Toutes</option>
          <option value="true">Actives</option><option value="false">Inactives</option></select></label>
      </FilterBar>
      <QueryView query={query}>{({ data, meta }) => (
        <Panel>
          {data.length ? (
            <Table label="Stocks par variante" headings={["SKU", "Produit", "Stock disponible", "Prix", "Statut", "Actions"]}>
              {data.map((variant) => (
                <tr key={variant.id}>
                  <td>{variant.sku}</td><td><Link href={`/produits/${variant.productId}/modifier`}>{variant.product.name}</Link></td>
                  <td>{variant.stockQuantity}</td><td>{money(variant.priceMillimes)}</td>
                  <td>{variant.isActive ? label(variant.product.status) : "Variante inactive"}</td>
                  <td><Link href={`/stocks/${variant.id}?produit=${variant.productId}`}>Consulter le stock</Link></td>
                </tr>
              ))}
            </Table>
          ) : <Empty>Aucune variante.</Empty>}
          <Pagination meta={meta} onPage={setPage} />
        </Panel>
      )}</QueryView>
    </div>
  );
}

export function StockDetailView({ id, productId }: { id: string; productId?: string }) {
  const refresh = useRefreshAdmin();
  const [page, setPage] = useState(1);
  const [validation, setValidation] = useState("");
  const operation = useRef<{ key: string; delta: number; reason: string } | null>(null);
  const product = useQuery({
    queryKey: ["admin", "product", productId],
    queryFn: ({ signal }) => adminGet("/api/v1/admin/products/{id}", { id: productId, signal }),
    enabled: !!productId,
  });
  const variant = product.data?.data.variants.find((item) => item.id === id);
  const history = useQuery({
    queryKey: ["admin", "stock-history", id, page],
    queryFn: ({ signal }) => adminGet("/api/v1/admin/variants/{id}/stock-movements", {
      id, filters: { page: String(page) }, signal,
    }),
  });
  const adjust = useMutation({
    mutationFn: ({ delta, reason, key }: NonNullable<typeof operation.current>) =>
      adminWrite("post", "/api/v1/admin/variants/{id}/stock-adjustments", { delta, reason, operationKey: key }, id),
    onSuccess: async () => { operation.current = null; setPage(1); await refresh(); },
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setValidation("");
    const form = event.currentTarget;
    const fields = new FormData(form);
    const delta = Number(formText(fields, "delta"));
    const reason = formText(fields, "reason");
    if (!Number.isInteger(delta) || delta === 0 || Math.abs(delta) > 1_000_000 || !reason) {
      setValidation("Indiquez un nombre entier non nul et le motif de l’ajustement.");
      return;
    }
    const previous = operation.current;
    const request = previous?.delta === delta && previous.reason === reason
      ? previous : { key: crypto.randomUUID(), delta, reason };
    operation.current = request;
    adjust.mutate(request, { onSuccess: () => form.reset() });
  }

  return (
    <div className="management-stack">
      <PageHeading title={variant ? `Stock · ${variant.sku}` : "Stock de la variante"}
        detail={variant ? `${product.data?.data.name} · ${variant.stockQuantity} unités disponibles` : undefined}
        action={<Link className="button button-outline" href="/stocks">Retour aux stocks</Link>} />
      {product.isError && <Notice error={product.error} />}
      <QueryView query={history}>{({ data, meta }) => (
        <>
          {product.data?.data.status !== "ARCHIVED" && <Panel title="Ajuster le stock">
            <form className="management-form" onSubmit={submit}>
              <fieldset disabled={adjust.isPending}>
                <div className="form-grid">
                  <label>Variation (+ ajout, − retrait)<input name="delta" type="number" step={1}
                    min={-1000000} max={1000000} required /></label>
                  <label>Motif<input name="reason" maxLength={120} required /></label>
                </div>
                <button className="button button-primary" type="submit">
                  {adjust.isPending ? "Ajustement en cours…" : "Appliquer l’ajustement"}
                </button>
              </fieldset>
            </form>
            {validation && <p className="form-error" role="alert">{validation}</p>}
            <Notice error={adjust.error} success={adjust.isSuccess ? "Stock ajusté." : undefined} />
          </Panel>}
          <Panel title="Historique des mouvements">
            {data.length ? <Table label="Mouvements de stock" headings={["Date (UTC)", "Variation", "Motif", "Commande"]}>
              {data.map((movement) => (
                <tr key={movement.id}><td>{dateTime(movement.createdAt)}</td>
                  <td>{movement.quantityDelta > 0 ? "+" : ""}{movement.quantityDelta}</td><td>{movement.reason}</td>
                  <td>{movement.orderId ? <Link href={`/commandes/${movement.orderId}`}>Voir la commande</Link> : "—"}</td></tr>
              ))}
            </Table> : <Empty>Aucun mouvement.</Empty>}
            <Pagination meta={meta} onPage={setPage} />
          </Panel>
        </>
      )}</QueryView>
    </div>
  );
}
