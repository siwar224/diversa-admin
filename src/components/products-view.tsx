"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ConfirmDialog } from "@/components/admin-dialog";
import { Empty, FilterBar, Notice, PageHeading, Pagination, Panel, QueryView, Table, useRefreshAdmin } from "@/components/admin-ui";
import { CategoryField, type Product } from "@/components/catalog-fields";
import { MediaPreview } from "@/components/media-preview";
import { ProductFormDialog } from "@/components/product-editor";
import { adminGet, adminWrite, type Filters } from "@/lib/api/admin";
import { label, money } from "@/lib/admin-format";

export function ProductsView({ startCreating = false }: { startCreating?: boolean }) {
  const router = useRouter();
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState<Filters>({});
  const [filterReset, setFilterReset] = useState(0);
  const [editor, setEditor] = useState<Product | "new" | null>(startCreating ? "new" : null);
  const [archiving, setArchiving] = useState<Product | null>(null);
  const [created, setCreated] = useState<string | null>(null);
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
      <PageHeading title="Produits" action={<button className="button button-primary" type="button"
        onClick={() => setEditor("new")}>Nouveau produit</button>} />
      {editor && <ProductFormDialog key={editor === "new" ? "new" : editor.id}
        product={editor === "new" ? undefined : editor}
        onCreated={(id) => { setCreated(id); setPage(1); }}
        onClose={() => {
          setEditor(null);
          if (startCreating) router.replace("/produits", { scroll: false });
        }} />}
      {archiving && <ConfirmDialog title="Archiver le produit"
        description={`Retirer « ${archiving.name} » du catalogue ?`}
        action="Archiver" destructive onClose={() => setArchiving(null)}
        onConfirm={() => archive.mutateAsync(archiving.id)} />}
      {created && <Panel><div className="action-row" role="status">
        <span>Brouillon créé.</span>
        <Link className="button button-outline" href={`/produits/${created}/modifier`}>Ouvrir la fiche</Link>
      </div></Panel>}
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
          <Notice success={archive.isSuccess ? "Produit archivé." : undefined} />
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
                    <td>{product.status !== "ARCHIVED" ? <div className="action-row">
                      <button type="button" className="button button-outline" aria-label={`Modifier ${product.name}`}
                        onClick={() => setEditor(product)}>Modifier</button>
                      <button type="button" className="button button-outline" aria-label={`Archiver ${product.name}`}
                        onClick={() => setArchiving(product)}>Archiver</button>
                    </div> : <span className="muted">Archivé</span>}</td>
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
