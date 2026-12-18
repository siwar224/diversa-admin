"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { AdminDialog, ConfirmDialog, DialogCancel } from "@/components/admin-dialog";
import { DateFields, Empty, FilterBar, Notice, PageHeading, Pagination, Panel, QueryView, Table, useRefreshAdmin } from "@/components/admin-ui";
import { adminGet, adminWrite, type AdminBody, type AdminResponse, type Filters } from "@/lib/api/admin";
import { dateTime, formText, label, money } from "@/lib/admin-format";

const statuses = ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"] as const;
type OrderSummary = AdminResponse<"/api/v1/admin/orders">["data"][number];
type Transition = AdminBody<"/api/v1/admin/orders/{id}/status", "patch">;

export function OrdersView() {
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState<Filters>({});
  const [selected, setSelected] = useState<OrderSummary | null>(null);
  const [updated, setUpdated] = useState(false);
  const query = useQuery({
    queryKey: ["admin", "orders", filters, page],
    queryFn: ({ signal }) => adminGet("/api/v1/admin/orders", { filters: { ...filters, page: String(page) }, signal }),
  });

  return (
    <div className="management-stack">
      <PageHeading title="Commandes" detail="Suivi des commandes simulées et de leurs changements de statut." />
      <Notice success={updated ? "Statut mis à jour." : undefined} />
      {selected && <OrderStatusDialog id={selected.id} number={selected.orderNumber}
        onClose={() => setSelected(null)} onUpdated={() => setUpdated(true)} />}
      <FilterBar onApply={(value) => { setFilters(value); setPage(1); }}>
        <DateFields />
        <label>Statut<select name="status"><option value="">Tous</option>
          {statuses.map((status) => <option value={status} key={status}>{label(status)}</option>)}
        </select></label>
      </FilterBar>
      <QueryView query={query}>{({ data, meta }) => (
        <Panel>
          {data.length ? <Table label="Commandes simulées" headings={["Commande", "Date (UTC)", "Statut", "Total simulé", "Actions"]}>
            {data.map((order) => (
              <tr key={order.id}><td><Link href={`/commandes/${order.id}`}>{order.orderNumber}</Link></td>
                <td>{dateTime(order.createdAt)}</td><td>{label(order.status)}</td>
                <td>{money(order.totalMillimes)}</td>
                <td>{order.status !== "DELIVERED" && order.status !== "CANCELLED" && (
                  <button className="button button-outline" type="button" aria-label={`Modifier le statut de ${order.orderNumber}`}
                    onClick={() => { setUpdated(false); setSelected(order); }}>Modifier le statut</button>
                )}</td></tr>
            ))}
          </Table> : <Empty>Aucune commande simulée.</Empty>}
          <Pagination meta={meta} onPage={setPage} />
        </Panel>
      )}</QueryView>
    </div>
  );
}

export function OrderDetailView({ id }: { id: string }) {
  const [editing, setEditing] = useState(false);
  const [updated, setUpdated] = useState(false);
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
            <Panel title="Statut de la commande">
              <p className="muted">{label(data.status)}</p>
              {data.allowedStatuses.length > 0 && <button className="button button-outline mt-3" type="button"
                onClick={() => { setUpdated(false); setEditing(true); }}>Modifier le statut</button>}
              <Notice success={updated ? "Statut mis à jour." : undefined} />
              {editing && <OrderStatusDialog id={id} number={data.orderNumber}
                onClose={() => setEditing(false)} onUpdated={() => setUpdated(true)} />}
            </Panel>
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

function OrderStatusDialog({ id, number, onClose, onUpdated }: {
  id: string;
  number: string;
  onClose: () => void;
  onUpdated: () => void;
}) {
  const refresh = useRefreshAdmin();
  const [cancelling, setCancelling] = useState<Transition | null>(null);
  const query = useQuery({
    queryKey: ["admin", "order", id],
    queryFn: ({ signal }) => adminGet("/api/v1/admin/orders/{id}", { id, signal }),
  });
  const transition = useMutation({
    mutationFn: (body: Transition) => adminWrite("patch", "/api/v1/admin/orders/{id}/status", body, id),
    onSuccess: async () => { await refresh(); onUpdated(); },
    onError: refresh,
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const status = query.data?.data.allowedStatuses.find((value) => value === formText(fields, "status"));
    if (!status) return;
    const change = { status, reason: formText(fields, "reason") || undefined };
    if (status === "CANCELLED") setCancelling(change);
    else transition.mutate(change);
  }

  return (
    <AdminDialog title={`Modifier le statut · ${number}`} onClose={onClose}
      busy={transition.isPending} closeRequested={transition.isSuccess}>
      <QueryView query={query}>{({ data: order }) => (
      order.allowedStatuses.length ? (
        <form className="management-form" onSubmit={submit}>
          <fieldset disabled={transition.isPending}>
            <label>Nouveau statut<select name="status" required defaultValue="" key={order.status}>
              <option value="" disabled>Sélectionner un statut</option>
              {order.allowedStatuses.map((status) => <option key={status} value={status}>{label(status)}</option>)}
            </select></label>
            <label>Motif (facultatif)<input name="reason" maxLength={240} /></label>
            <div className="dialog-actions">
              <DialogCancel />
              <button className="button button-primary" type="submit">
                {transition.isPending ? "Mise à jour…" : "Appliquer le changement"}
              </button>
            </div>
          </fieldset>
        </form>
      ) : <p className="muted">Le statut actuel est définitif.</p>
      )}</QueryView>
      <Notice error={cancelling ? undefined : transition.error} />
      {cancelling && <ConfirmDialog title="Annuler la commande"
        description="Cette commande simulée sera annulée et les unités seront remises en stock."
        action="Annuler la commande" destructive onClose={() => setCancelling(null)}
        onConfirm={() => transition.mutateAsync(cancelling)} />}
    </AdminDialog>
  );
}
