"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import { AdminDialog, DialogCancel } from "@/components/admin-dialog";
import { Empty, FilterBar, Notice, PageHeading, Pagination, Panel, QueryView, Table, useRefreshAdmin } from "@/components/admin-ui";
import { adminGet, adminWrite, type Filters } from "@/lib/api/admin";
import { dateTime, formText, label, money } from "@/lib/admin-format";

export function StockView() {
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState<Filters>({});
  const [selected, setSelected] = useState<{ id: string; sku: string } | null>(null);
  const [adjusted, setAdjusted] = useState(false);
  const query = useQuery({
    queryKey: ["admin", "stock", filters, page],
    queryFn: ({ signal }) => adminGet("/api/v1/admin/variants", { filters: { ...filters, page: String(page) }, signal }),
  });

  return (
    <div className="management-stack">
      <PageHeading title="Stocks" detail="Le SKU est la référence unique d’une variante. Consultez et ajustez son stock ici." />
      <Notice success={adjusted ? "Stock ajusté." : undefined} />
      {selected && <StockAdjustmentDialog id={selected.id} sku={selected.sku}
        onClose={() => setSelected(null)} onAdjusted={() => setAdjusted(true)} />}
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
                  <td><div className="action-row">
                    <Link href={`/stocks/${variant.id}?produit=${variant.productId}`}>Mouvements</Link>
                    {variant.product.status !== "ARCHIVED" && <button type="button" className="button button-outline"
                      aria-label={`Ajuster le stock de ${variant.sku}`}
                      onClick={() => { setAdjusted(false); setSelected(variant); }}>Ajuster</button>}
                  </div></td>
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
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState(false);
  const [adjusted, setAdjusted] = useState(false);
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

  return (
    <div className="management-stack">
      <PageHeading title={variant ? `Stock · ${variant.sku}` : "Stock de la variante"}
        detail={variant ? `${product.data?.data.name} · ${variant.stockQuantity} unités disponibles` : undefined}
        action={<div className="action-row">
          <Link className="button button-outline" href="/stocks">Retour aux stocks</Link>
          {history.data && product.data?.data.status !== "ARCHIVED" &&
            <button className="button button-primary" type="button"
              onClick={() => { setAdjusted(false); setEditing(true); }}>Ajuster le stock</button>}
        </div>} />
      {product.isError && <Notice error={product.error} />}
      <Notice success={adjusted ? "Stock ajusté." : undefined} />
      {editing && <StockAdjustmentDialog id={id} sku={variant?.sku} onClose={() => setEditing(false)}
        onAdjusted={() => { setAdjusted(true); setPage(1); }} />}
      <QueryView query={history}>{({ data, meta }) => (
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
      )}</QueryView>
    </div>
  );
}

function StockAdjustmentDialog({ id, sku, onClose, onAdjusted }: {
  id: string;
  sku?: string;
  onClose: () => void;
  onAdjusted: () => void;
}) {
  const refresh = useRefreshAdmin();
  const [validation, setValidation] = useState("");
  const operation = useRef<{ key: string; delta: number; reason: string } | null>(null);
  const adjust = useMutation({
    mutationFn: ({ delta, reason, key }: NonNullable<typeof operation.current>) =>
      adminWrite("post", "/api/v1/admin/variants/{id}/stock-adjustments", { delta, reason, operationKey: key }, id),
    onSuccess: async () => { operation.current = null; await refresh(); onAdjusted(); },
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
    adjust.mutate(request);
  }

  return (
    <AdminDialog title={sku ? `Ajuster le stock · ${sku}` : "Ajuster le stock"}
      onClose={onClose} busy={adjust.isPending} closeRequested={adjust.isSuccess}>
      <form className="management-form" onSubmit={submit}>
        <fieldset disabled={adjust.isPending}>
          <div className="form-grid">
            <label>Variation (+ ajout, − retrait)<input name="delta" type="number" step={1}
              min={-1000000} max={1000000} required /></label>
            <label>Motif<input name="reason" maxLength={120} required /></label>
          </div>
          <div className="dialog-actions">
            <DialogCancel />
            <button className="button button-primary" type="submit">
              {adjust.isPending ? "Ajustement en cours…" : "Appliquer l’ajustement"}
            </button>
          </div>
        </fieldset>
      </form>
      {validation && <p className="form-error" role="alert">{validation}</p>}
      <Notice error={adjust.error} />
    </AdminDialog>
  );
}
