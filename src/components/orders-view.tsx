"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { DateFields, Empty, FilterBar, Notice, PageHeading, Pagination, Panel, QueryView, Table, useRefreshAdmin } from "@/components/admin-ui";
import { adminGet, adminWrite, type AdminBody, type AdminResponse, type Filters } from "@/lib/api/admin";
import { dateTime, formText, label, money } from "@/lib/admin-format";

const statuses = ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"] as const;
type Order = AdminResponse<"/api/v1/admin/orders/{id}">["data"];
type Transition = AdminBody<"/api/v1/admin/orders/{id}/status", "patch">;

export function OrdersView() {
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState<Filters>({});
  const query = useQuery({
    queryKey: ["admin", "orders", filters, page],
    queryFn: ({ signal }) => adminGet("/api/v1/admin/orders", { filters: { ...filters, page: String(page) }, signal }),
  });

  return (
    <div className="management-stack">
      <PageHeading title="Commandes" detail="Suivi des commandes simulées et de leurs changements de statut." />
      <FilterBar onApply={(value) => { setFilters(value); setPage(1); }}>
        <DateFields />
        <label>Statut<select name="status"><option value="">Tous</option>
          {statuses.map((status) => <option value={status} key={status}>{label(status)}</option>)}
        </select></label>
      </FilterBar>
      <QueryView query={query}>{({ data, meta }) => (
        <Panel>
          {data.length ? <Table label="Commandes simulées" headings={["Commande", "Date (UTC)", "Statut", "Total simulé"]}>
            {data.map((order) => (
              <tr key={order.id}><td><Link href={`/commandes/${order.id}`}>{order.orderNumber}</Link></td>
                <td>{dateTime(order.createdAt)}</td><td>{label(order.status)}</td>
                <td>{money(order.totalMillimes)}</td></tr>
            ))}
          </Table> : <Empty>Aucune commande simulée.</Empty>}
          <Pagination meta={meta} onPage={setPage} />
        </Panel>
      )}</QueryView>
    </div>
  );
}

export function OrderDetailView({ id }: { id: string }) {
  const query = useQuery({
    queryKey: ["admin", "order", id],
    queryFn: ({ signal }) => adminGet("/api/v1/admin/orders/{id}", { id, signal }),
  });

  return (
    <div className="management-stack">
      <QueryView query={query}>{({ data }) => (
        <>
          <PageHeading title={`Commande ${data.orderNumber}`}
            detail={`Simulation · ${label(data.status)} · ${dateTime(data.createdAt)} UTC`}
            action={<Link className="button button-outline" href="/commandes">Retour aux commandes</Link>} />
          <div className="management-split">
            <Panel title="Récapitulatif simulé">
              <dl className="summary-list">
                <div><dt>Sous-total</dt><dd>{money(data.subtotalMillimes)}</dd></div>
                <div><dt>Livraison ({data.deliveryName})</dt><dd>{money(data.shippingMillimes)}</dd></div>
                <div><dt>Total simulé</dt><dd>{money(data.totalMillimes)}</dd></div>
              </dl>
            </Panel>
            <OrderTransition order={data} />
          </div>
          <Panel title="Articles de la commande">
            <Table label="Articles de la commande" headings={["Produit", "Variante", "SKU", "Prix unitaire", "Quantité", "Total"]}>
              {data.items.map((item) => (
                <tr key={item.id}><td>{item.productName}</td><td>{item.variantLabel}</td><td>{item.sku}</td>
                  <td>{money(item.unitPriceMillimes)}</td><td>{item.quantity}</td><td>{money(item.lineTotalMillimes)}</td></tr>
              ))}
            </Table>
          </Panel>
          <Panel title="Historique des statuts">
            {data.history.length ? <Table label="Historique des statuts" headings={["Date (UTC)", "Ancien statut", "Nouveau statut", "Motif"]}>
              {data.history.map((item) => (
                <tr key={item.id}><td>{dateTime(item.createdAt)}</td><td>{item.fromStatus ? label(item.fromStatus) : "—"}</td>
                  <td>{label(item.toStatus)}</td><td>{item.reason || "—"}</td></tr>
              ))}
            </Table> : <Empty>Aucun changement de statut.</Empty>}
          </Panel>
        </>
      )}</QueryView>
    </div>
  );
}

function OrderTransition({ order }: { order: Order }) {
  const refresh = useRefreshAdmin();
  const transition = useMutation({
    mutationFn: (body: Transition) => adminWrite("patch", "/api/v1/admin/orders/{id}/status", body, order.id),
    onSuccess: refresh,
    onError: refresh,
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    const status = order.allowedStatuses.find((value) => value === formText(fields, "status"));
    if (!status) return;
    if (status === "CANCELLED" && !window.confirm("Annuler cette commande simulée ? Les unités seront remises en stock.")) return;
    transition.mutate({ status, reason: formText(fields, "reason") || undefined }, { onSuccess: () => form.reset() });
  }

  return (
    <Panel title="Statut de la commande">
      {order.allowedStatuses.length ? (
        <form className="management-form" onSubmit={submit}>
          <fieldset disabled={transition.isPending}>
            <label>Nouveau statut<select name="status" required defaultValue="" key={order.status}>
              <option value="" disabled>Sélectionner un statut</option>
              {order.allowedStatuses.map((status) => <option key={status} value={status}>{label(status)}</option>)}
            </select></label>
            <label>Motif (facultatif)<input name="reason" maxLength={240} /></label>
            <button className="button button-primary" type="submit">
              {transition.isPending ? "Mise à jour…" : "Appliquer le changement"}
            </button>
          </fieldset>
        </form>
      ) : <p className="muted">Le statut actuel est définitif.</p>}
      <Notice error={transition.error} success={transition.isSuccess ? "Statut mis à jour." : undefined} />
    </Panel>
  );
}
