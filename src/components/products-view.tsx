"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { Empty, FilterBar, Notice, PageHeading, Pagination, Panel, QueryView, Table, useRefreshAdmin } from "@/components/admin-ui";
import { CategoryField } from "@/components/catalog-fields";
import { MediaPreview } from "@/components/media-preview";
import { adminGet, adminWrite, type Filters } from "@/lib/api/admin";
import { label, money } from "@/lib/admin-format";

export function ProductsView() {
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState<Filters>({});
  const [filterReset, setFilterReset] = useState(0);
  const refresh = useRefreshAdmin();
  const archive = useMutation({
    mutationFn: (id: string) => adminWrite("post", "/api/v1/admin/products/{id}/archive", {}, id),
    onSuccess: refresh,
  });
  const query = useQuery({
    queryKey: ["admin", "products", filters, page],
    queryFn: ({ signal }) => adminGet("/api/v1/admin/products", { filters: { ...filters, page: String(page) }, signal }),
  });

  return (
    <div className="management-stack">
      <PageHeading title="Produits" action={<Link className="button button-primary" href="/produits/nouveau">Nouveau produit</Link>} />
      <FilterBar onApply={(value) => {
        if (!Object.keys(value).length) setFilterReset((count) => count + 1);
        setFilters(value);
        setPage(1);
      }}>
        <label>Rechercher<input name="q" type="search" maxLength={100} /></label>
        <CategoryField key={filterReset} />
        <label>Statut<select name="status"><option value="">Tous</option>
          {["DRAFT", "ACTIVE", "ARCHIVED"].map((status) => <option key={status} value={status}>{label(status)}</option>)}
        </select></label>
      </FilterBar>
      <QueryView query={query}>{({ data, meta }) => (
        <Panel>
          <Notice error={archive.error} success={archive.isSuccess ? "Produit archivé." : undefined} />
          {data.length ? (
            <Table label="Produits" headings={["Produit", "SKU", "Prix", "Stock actif", "Statut", "Actions"]}>
              {data.map((product) => {
                const cover = product.images[0];
                const active = product.variants.filter((variant) => variant.isActive);
                const prices = active.map((variant) => variant.priceMillimes);
                const low = Math.min(...prices);
                const high = Math.max(...prices);
                return (
                  <tr key={product.id}>
                    <td><div className="flex items-center gap-3">
                      {cover && <MediaPreview id={cover.mediaAssetId} size={44} />}
                      <Link href={`/produits/${product.id}/modifier`}>{product.name}</Link>
                    </div></td>
                    <td>{product.variants[0]?.sku ?? "—"}{product.variants.length > 1 ? ` +${product.variants.length - 1}` : ""}</td>
                    <td>{!prices.length ? "—" : low === high ? money(low) : `${money(low)} à ${money(high)}`}</td>
                    <td>{active.reduce((sum, item) => sum + item.stockQuantity, 0)}</td>
                    <td>{label(product.status)}</td>
                    <td>{product.status !== "ARCHIVED" ? <button type="button" className="button button-outline"
                      disabled={archive.isPending} aria-label={`Archiver ${product.name}`} onClick={() => {
                        if (window.confirm(`Archiver « ${product.name} » ? Le produit sera retiré du catalogue.`)) {
                          archive.mutate(product.id);
                        }
                      }}>Archiver</button> : <span className="muted">Archivé</span>}</td>
                  </tr>
                );
              })}
            </Table>
          ) : <Empty>Aucun produit.</Empty>}
          <Pagination meta={meta} onPage={setPage} />
        </Panel>
      )}</QueryView>
    </div>
  );
}
