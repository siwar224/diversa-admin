"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { DateFields, Empty, FilterBar, PageHeading, Panel, QueryView, Table } from "@/components/admin-ui";
import { adminGet, type Filters } from "@/lib/api/admin";
import { dateTime, label, money } from "@/lib/admin-format";

export function DashboardView() {
  const [filters, setFilters] = useState<Filters>({});
  const query = useQuery({
    queryKey: ["admin", "dashboard", filters],
    queryFn: ({ signal }) => adminGet("/api/v1/admin/dashboard", { filters, signal }),
  });

  return (
    <div className="management-stack">
      <PageHeading title="Tableau de bord" detail="Catalogue, alertes de stock et commandes simulées." />
      <FilterBar onApply={setFilters}><DateFields /></FilterBar>
      <QueryView query={query}>
        {({ data }) => {
          const dates = data.simulatedOrders.series;
          const maxOrders = Math.max(1, ...dates.map((day) => day.count));
          const maxCategory = data.categories.reduce((max, item) => Math.max(max, item.count), 1);
          const end = new Date(new Date(data.toExclusive).getTime() - 86_400_000).toISOString().slice(0, 10);
          return (
          <>
            <p className="muted">Période du {data.from.slice(0, 10)} au {end} (UTC)</p>
            <div className="metric-grid">
              <Panel title="Produits visibles"><strong>{data.products.visible}</strong>
                <p className="muted">{data.products.draft} brouillons · {data.products.archived} archivés</p></Panel>
              <Panel title="Stocks bas"><strong>{data.lowStockCount}</strong>
                <p className="muted">Seuil de {data.lowStockThreshold} unités</p></Panel>
              <Panel title="Commandes simulées"><strong>{data.simulatedOrders.count}</strong>
                <p className="muted">Hors annulations</p></Panel>
              <Panel title="Total simulé"><strong>{money(data.simulatedOrders.totalMillimes)}</strong>
                <p className="muted">Hors annulations</p></Panel>
            </div>
            <div className="management-split">
              <Panel title="Commandes simulées par jour (UTC)">
                {dates.length ? (
                  <Table label="Commandes simulées par jour" headings={["Jour", "Commandes", "Total simulé"]}>
                    {dates.map((day) => (
                      <tr key={day.date}><td>{day.date}</td><td><div className="flex items-center gap-2">
                        <meter className="volume-meter" aria-hidden="true" max={maxOrders} value={day.count} />
                        <span>{day.count}</span>
                      </div></td><td>{money(day.totalMillimes)}</td></tr>
                    ))}
                  </Table>
                ) : <Empty>Aucune commande simulée sur cette période.</Empty>}
              </Panel>
              <Panel title="Produits visibles par catégorie">
                {data.categories.length ? (
                  <dl className="summary-list">{data.categories.map((item) => (
                    <div key={item.id}><dt>{item.name}</dt><dd className="flex items-center gap-2">
                      <meter className="volume-meter" aria-hidden="true" max={maxCategory} value={item.count} />
                      <span>{item.count}</span>
                    </dd></div>
                  ))}</dl>
                ) : <Empty>Aucune catégorie avec des produits visibles.</Empty>}
              </Panel>
            </div>
            <div className="management-split">
              <Panel title="Commandes récentes">
                {data.recentOrders.length ? (
                  <Table label="Commandes récentes" headings={["Commande", "Statut", "Total simulé"]}>
                    {data.recentOrders.map((order) => (
                      <tr key={order.id}><td><Link href={`/commandes/${order.id}`}>{order.orderNumber}</Link></td>
                        <td>{label(order.status)}</td><td>{money(order.totalMillimes)}</td></tr>
                    ))}
                  </Table>
                ) : <Empty>Aucune commande récente.</Empty>}
              </Panel>
              <Panel title="Alertes de stock">
                {data.lowStock.length ? (
                  <Table label="Stocks bas" headings={["SKU", "Produit", "Unités"]}>
                    {data.lowStock.map((item) => (
                      <tr key={item.id}><td><Link href={`/stocks/${item.id}?produit=${item.product.id}`}>{item.sku}</Link></td>
                        <td>{item.product.name}</td><td>{item.stockQuantity}</td></tr>
                    ))}
                  </Table>
                ) : <Empty>Aucun stock au seuil d’alerte.</Empty>}
              </Panel>
            </div>
            <Panel title="Activité récente">
              {data.activity.length ? (
                <Table label="Activité récente" headings={["Date (UTC)", "Action", "Ressource"]}>
                  {data.activity.map((item) => (
                    <tr key={item.id}><td>{dateTime(item.createdAt)}</td><td>{label(item.action)}</td>
                      <td>{label(item.entityType)}</td></tr>
                  ))}
                </Table>
              ) : <Empty>Aucune activité enregistrée.</Empty>}
            </Panel>
          </>
          );
        }}
      </QueryView>
    </div>
  );
}
