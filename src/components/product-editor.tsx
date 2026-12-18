"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import { AdminDialog, ConfirmDialog, DialogCancel } from "@/components/admin-dialog";
import { Notice, PageHeading, Panel, QueryView, Table, useRefreshAdmin } from "@/components/admin-ui";
import { CategoryField, readVariant, VariantFields, VariantGuide, type Product, type Variant } from "@/components/catalog-fields";
import { ProductImages } from "@/components/product-images";
import { adminGet, adminWrite, type AdminBody } from "@/lib/api/admin";
import { formText, label, money } from "@/lib/admin-format";

type CreateProduct = AdminBody<"/api/v1/admin/products", "post">;
type EditProduct = AdminBody<"/api/v1/admin/products/{id}", "patch">;

export function ProductDetailView({ id }: { id: string }) {
  const [editing, setEditing] = useState(false);
  const query = useQuery({
    queryKey: ["admin", "product", id],
    queryFn: ({ signal }) => adminGet("/api/v1/admin/products/{id}", { id, signal }),
  });
  return (
    <div className="management-stack">
      <QueryView query={query}>{({ data }) => (
        <>
          <PageHeading title={data.name} detail={label(data.status)}
            action={<Link className="button button-outline" href="/produits">Retour aux produits</Link>} />
          <ProductActions product={data} onEdit={() => setEditing(true)} />
          <Panel title="Fiche produit">
            <dl className="summary-list">
              <div><dt>Identifiant URL</dt><dd>{data.slug}</dd></div>
              <div><dt>Mise en avant</dt><dd>{data.isFeatured ? "Oui" : "Non"}</dd></div>
            </dl>
            <p className="mt-3 whitespace-pre-wrap text-sm">{data.description}</p>
          </Panel>
          {editing && <ProductFormDialog product={data} onClose={() => setEditing(false)} />}
          <VariantManager product={data} />
          <ProductImages key={data.id} product={data} />
        </>
      )}</QueryView>
    </div>
  );
}

function ProductActions({ product, onEdit }: { product: Product; onEdit: () => void }) {
  const refresh = useRefreshAdmin();
  const [action, setAction] = useState<"publish" | "archive" | null>(null);
  const change = useMutation({
    mutationFn: (action: "publish" | "archive") => action === "publish"
      ? adminWrite("post", "/api/v1/admin/products/{id}/publish", {}, product.id)
      : adminWrite("post", "/api/v1/admin/products/{id}/archive", {}, product.id),
    onSuccess: refresh,
  });
  if (product.status === "ARCHIVED" && !action && !change.isSuccess) return null;
  return (
    <Panel>
      {product.status !== "ARCHIVED" && <div className="action-row">
        <button className="button button-outline" type="button" onClick={onEdit}>Modifier le produit</button>
        {product.status === "DRAFT" && <button className="button button-primary" type="button"
          onClick={() => setAction("publish")}>Publier</button>}
        <button className="button button-outline" type="button" disabled={change.isPending}
          onClick={() => setAction("archive")}>Archiver</button>
      </div>}
      <Notice success={change.isSuccess ? "Statut mis à jour." : undefined} />
      {action && <ConfirmDialog title={action === "publish" ? "Publier le produit" : "Archiver le produit"}
        description={action === "publish" ? `Rendre « ${product.name} » visible dans le catalogue ?`
          : `Retirer « ${product.name} » du catalogue ?`}
        action={action === "publish" ? "Publier" : "Archiver"} destructive={action === "archive"}
        onClose={() => setAction(null)} onConfirm={() => change.mutateAsync(action)} />}
    </Panel>
  );
}

export function ProductFormDialog({ product, onCreated, onClose }: {
  product?: Product;
  onCreated?: (id: string) => void;
  onClose: () => void;
}) {
  const refresh = useRefreshAdmin();
  const [variants, setVariants] = useState<number[]>([0]);
  const [validation, setValidation] = useState("");
  const nextVariant = useRef(1);
  const create = useMutation({
    mutationFn: (body: CreateProduct) => adminWrite("post", "/api/v1/admin/products", body),
    onSuccess: async ({ data }) => { await refresh(); onCreated?.(data.id); },
  });
  const edit = useMutation({
    mutationFn: (body: EditProduct) => adminWrite("patch", "/api/v1/admin/products/{id}", body, product?.id),
    onSuccess: refresh,
  });
  const archived = product?.status === "ARCHIVED";

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setValidation("");
    const fields = new FormData(event.currentTarget);
    const categoryId = formText(fields, "categoryId");
    const otherFields = {
      name: formText(fields, "name"), slug: formText(fields, "slug"), description: formText(fields, "description"),
      isFeatured: fields.has("featured"),
    };
    if (product) {
      edit.mutate({ ...otherFields, ...(categoryId === product.categoryId ? {} : { categoryId }) });
      return;
    }
    try {
      create.mutate({ ...otherFields, categoryId, variants: variants.map((key) => readVariant(fields, String(key))) });
    } catch (error) {
      setValidation(error instanceof Error ? error.message : "Vérifiez les variantes.");
    }
  }

  return (
    <AdminDialog title={product ? `Modifier ${product.name}` : "Nouveau produit"}
      busy={create.isPending || edit.isPending} onClose={onClose} closeRequested={create.isSuccess || edit.isSuccess} wide>
      <form className="management-form" onSubmit={submit}>
        <fieldset disabled={archived || create.isPending || edit.isPending}>
          <div className="form-grid">
            <label>Nom<input name="name" required maxLength={160} defaultValue={product?.name} /></label>
            <label>Identifiant URL<input name="slug" required maxLength={160}
              pattern="[a-z0-9]+(-[a-z0-9]+)*" defaultValue={product?.slug} /></label>
          </div>
          <CategoryField initial={product?.categoryId} required />
          <label>Description<textarea name="description" required maxLength={5000} rows={5}
            defaultValue={product?.description} /></label>
          <label className="check-field"><input name="featured" type="checkbox" defaultChecked={product?.isFeatured} />
            Mettre en avant</label>
          {!product && (
            <>
              <p className="muted">Le produit sera enregistré en brouillon. Ajoutez ses images avant de le publier.</p>
              <VariantGuide />
              {variants.map((key, index) => <fieldset key={key} className="variant-fields">
                <legend>Variante {index + 1}</legend>
                <VariantFields suffix={String(key)} />
                {variants.length > 1 && <button className="button button-outline" type="button"
                  onClick={() => setVariants((current) => current.filter((value) => value !== key))}>Retirer la variante</button>}
              </fieldset>)}
              {variants.length < 100 && <button className="button button-outline" type="button"
                onClick={() => {
                  const key = nextVariant.current++;
                  setVariants((current) => [...current, key]);
                }}>Ajouter une variante</button>}
            </>
          )}
          <div className="dialog-actions">
            <DialogCancel />
            {!archived && <button className="button button-primary" type="submit">
              {create.isPending || edit.isPending ? "Enregistrement…" : product ? "Enregistrer" : "Créer le brouillon"}
            </button>}
          </div>
        </fieldset>
      </form>
      {validation && <p role="alert" className="form-error">{validation}</p>}
      <Notice error={create.error ?? edit.error} />
    </AdminDialog>
  );
}

function VariantManager({ product }: { product: Product }) {
  const [current, setCurrent] = useState<Variant | "new" | null>(null);
  const editable = product.status !== "ARCHIVED";

  return (
    <Panel title="Variantes et stock">
      <p className="muted mb-4">
        Gérer une variante par combinaison d’options. Le prix et le stock sont suivis par SKU.
      </p>
      <Table label="Variantes du produit" headings={["SKU", "Options", "Prix", "Stock", "Actions"]}>
        {product.variants.map((variant) => (
          <tr key={variant.id}>
            <td>{variant.sku}{variant.isActive ? "" : " · inactive"}</td>
            <td>{Object.entries(variant.attributes ?? {}).map(([key, value]) =>
              `${key} : ${String(value)}`).join(" · ") || "Standard"}</td>
            <td>{money(variant.priceMillimes)}</td>
            <td>{variant.stockQuantity}</td>
            <td><div className="action-row">
              {editable && <button className="button button-outline" type="button"
                aria-label={`Modifier ${variant.sku}`} onClick={() => setCurrent(variant)}>Modifier</button>}
              <Link href={`/stocks/${variant.id}?produit=${product.id}`}>Mouvements</Link>
            </div></td>
          </tr>
        ))}
      </Table>
      {editable && (
        <>
          <button className="button button-outline mt-4" type="button" onClick={() => setCurrent("new")}>Ajouter une variante</button>
          {current && <VariantEditor key={current === "new" ? "new" : current.id} productId={product.id}
            variant={current === "new" ? undefined : current} onClose={() => setCurrent(null)} />}
        </>
      )}
    </Panel>
  );
}

function VariantEditor({ productId, variant, onClose }: { productId: string; variant?: Variant; onClose: () => void }) {
  const refresh = useRefreshAdmin();
  const [validation, setValidation] = useState("");
  const save = useMutation({
    mutationFn: (body: ReturnType<typeof readVariant>) => variant
      ? adminWrite("patch", "/api/v1/admin/variants/{id}", body, variant.id)
      : adminWrite("post", "/api/v1/admin/products/{id}/variants", body, productId),
    onSuccess: refresh,
  });
  return (
    <AdminDialog title={variant ? `Modifier ${variant.sku}` : "Nouvelle variante"}
      onClose={onClose} busy={save.isPending} closeRequested={save.isSuccess}>
    <VariantGuide />
    <form className="management-form" onSubmit={(event) => {
      event.preventDefault();
      setValidation("");
      try {
        save.mutate(readVariant(new FormData(event.currentTarget)));
      } catch (error) {
        setValidation(error instanceof Error ? error.message : "Vérifiez les champs.");
      }
    }}>
      <fieldset disabled={save.isPending}>
        <VariantFields variant={variant} />
        <div className="dialog-actions">
          <DialogCancel />
          <button className="button button-primary" type="submit">{save.isPending ? "Enregistrement…" : "Enregistrer"}</button>
        </div>
      </fieldset>
      {validation && <p role="alert" className="form-error">{validation}</p>}
      <Notice error={save.error} />
    </form>
    </AdminDialog>
  );
}
