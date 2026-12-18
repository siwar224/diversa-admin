"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { DateFields, Empty, FilterBar, PageHeading, Pagination, Panel, QueryView, Table } from "@/components/admin-ui";
import { adminGet, type Filters } from "@/lib/api/admin";
import { dateTime, label } from "@/lib/admin-format";

export function AuditView() {
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState<Filters>({});
  const query = useQuery({
    queryKey: ["admin", "audit", filters, page],
    queryFn: ({ signal }) => adminGet("/api/v1/admin/audit", { filters: { ...filters, page: String(page) }, signal }),
  });

  return (
    <div className="management-stack">
      <PageHeading title="Journal" detail="Historique des actions et références de requête." />
      <FilterBar onApply={(value) => { setFilters(value); setPage(1); }}>
        <DateFields />
        <label>Ressource<select name="entityType"><option value="">Toutes</option>
          <option value="Category">Catégorie</option><option value="Product">Produit</option>
          <option value="ProductVariant">Variante</option><option value="MediaAsset">Média</option>
          <option value="StockMovement">Mouvement de stock</option><option value="Order">Commande</option>
        </select></label>
      </FilterBar>
      <QueryView query={query}>{({ data, meta }) => (
        <Panel>
          {data.length ? <Table label="Journal d’audit" headings={["Date (UTC)", "Action", "Ressource", "Identifiant", "Référence de requête"]}>
            {data.map((item) => (
              <tr key={item.id}><td>{dateTime(item.createdAt)}</td><td>{label(item.action)}</td>
                <td>{label(item.entityType)}</td><td className="identifier">{item.entityId ?? "—"}</td>
                <td className="identifier">{item.requestId}</td></tr>
            ))}
          </Table> : <Empty>Aucune action enregistrée.</Empty>}
          <Pagination meta={meta} onPage={setPage} />
        </Panel>
      )}</QueryView>
    </div>
  );
}
