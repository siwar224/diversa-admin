"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { AdminDialog, ConfirmDialog } from "@/components/admin-dialog";
import { Empty, FilterBar, Notice, PageHeading, Pagination, Panel, QueryView, Table, useRefreshAdmin } from "@/components/admin-ui";
import { MediaPreview } from "@/components/media-preview";
import { adminDelete, adminGet, adminWrite, uploadMedia, type AdminBody, type AdminResponse, type Filters } from "@/lib/api/admin";
import { formText } from "@/lib/admin-format";

type Category = AdminResponse<"/api/v1/admin/categories/{id}">["data"];
type CategoryInput = AdminBody<"/api/v1/admin/categories", "post">;

export function CategoriesView() {
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState<Filters>({});
  const [editing, setEditing] = useState<Category | "new" | null>(null);
  const query = useQuery({
    queryKey: ["admin", "categories", filters, page],
    queryFn: ({ signal }) => adminGet("/api/v1/admin/categories", {
      filters: { ...filters, page: String(page) }, signal,
    }),
  });

  return (
    <div className="management-stack">
      <PageHeading title="Catégories" action={<button className="button button-primary" type="button"
        onClick={() => setEditing("new")}>Nouvelle catégorie</button>} />
      {editing && <CategoryEditor key={editing === "new" ? "new" : editing.id}
        category={editing === "new" ? undefined : editing} onClose={() => setEditing(null)} />}
      <FilterBar onApply={(values) => { setFilters(values); setPage(1); }}>
        <label>Rechercher<input name="q" type="search" maxLength={100} /></label>
        <label>Visibilité<select name="active"><option value="">Toutes</option>
          <option value="true">Actives</option><option value="false">Inactives</option></select></label>
      </FilterBar>
      <QueryView query={query}>{({ data, meta }) => (
        <Panel>
          {data.length ? (
            <Table label="Catégories" headings={["Catégorie", "Identifiant URL", "Ordre", "Visibilité", "Actions"]}>
              {data.map((category) => (
                <tr key={category.id}>
                  <td><div className="flex items-center gap-3">
                    {category.imageId && <MediaPreview id={category.imageId} size={44} />}{category.name}
                  </div></td>
                  <td>{category.slug}</td><td>{category.sortOrder}</td>
                  <td>{category.isActive ? "Active" : "Inactive"}</td>
                  <td><button type="button" className="button button-outline"
                    aria-label={`Modifier ${category.name}`} onClick={() => setEditing(category)}>Modifier</button></td>
                </tr>
              ))}
            </Table>
          ) : <Empty>Aucune catégorie.</Empty>}
          <Pagination meta={meta} onPage={setPage} />
        </Panel>
      )}</QueryView>
    </div>
  );
}

function CategoryEditor({ category, onClose }: { category?: Category; onClose: () => void }) {
  const refresh = useRefreshAdmin();
  const [cover, setCover] = useState(category?.imageId ?? null);
  const [confirmation, setConfirmation] = useState<"category" | "image" | null>(null);
  const save = useMutation({
    mutationFn: (body: CategoryInput) => category
      ? adminWrite("patch", "/api/v1/admin/categories/{id}", body, category.id)
      : adminWrite("post", "/api/v1/admin/categories", body),
    onSuccess: async () => { await refresh(); onClose(); },
  });
  const remove = useMutation({
    mutationFn: (id: string) => adminDelete("/api/v1/admin/categories/{id}", id),
    onSuccess: async () => { await refresh(); onClose(); },
  });
  const upload = useMutation({ mutationFn: uploadMedia, onSuccess: ({ data }) => setCover(data.id) });
  const staged = cover && cover !== category?.imageId ? cover : null;
  const deleteStaged = useMutation({
    mutationFn: (id: string) => adminDelete("/api/v1/admin/media/{id}", id),
    onSuccess: () => setCover(category?.imageId ?? null),
  });
  const busy = save.isPending || remove.isPending || upload.isPending || deleteStaged.isPending;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    save.mutate({
      name: formText(fields, "name"), slug: formText(fields, "slug"),
      description: formText(fields, "description") || null,
      sortOrder: Number(formText(fields, "sortOrder")), isActive: fields.has("active"), imageId: cover,
    });
  }

  return (
    <AdminDialog title={category ? `Modifier ${category.name}` : "Nouvelle catégorie"} onClose={onClose} busy={busy}>
      <form className="management-form" onSubmit={submit}>
        <fieldset disabled={busy}>
          <div className="form-grid">
            <label>Nom<input name="name" required maxLength={120} defaultValue={category?.name} /></label>
            <label>Identifiant URL<input name="slug" required maxLength={120}
              pattern="[a-z0-9]+(-[a-z0-9]+)*" defaultValue={category?.slug} /></label>
            <label>Ordre<input name="sortOrder" type="number" required min={0} max={100000}
              defaultValue={category?.sortOrder ?? 0} /></label>
            <label className="check-field"><input name="active" type="checkbox"
              defaultChecked={category?.isActive ?? true} /> Catégorie active</label>
          </div>
          <label>Description<textarea name="description" maxLength={2000}
            defaultValue={category?.description ?? ""} /></label>
          <div className="flex flex-wrap items-end gap-3">
            {cover && <MediaPreview id={cover} alt="Image de couverture" />}
            {!staged && <label>Image de couverture<input type="file" accept="image/jpeg,image/png,image/webp"
              onChange={(event) => {
                const file = event.currentTarget.files?.[0];
                if (file) upload.mutate(file);
                event.currentTarget.value = "";
              }} /></label>}
            {cover && <button className="button button-outline" type="button" onClick={() => {
              if (!staged) setCover(null);
              else setConfirmation("image");
            }}>{staged ? "Supprimer le fichier importé" : "Retirer la couverture"}</button>}
          </div>
          <div className="dialog-actions">
            <button className="button button-outline" type="button" onClick={onClose}>Annuler</button>
            <button className="button button-primary" type="submit">
              {save.isPending ? "Enregistrement…" : "Enregistrer"}
            </button>
            {category && <button className="button button-danger" type="button"
              onClick={() => setConfirmation("category")}>Supprimer la catégorie</button>}
          </div>
        </fieldset>
        {upload.isPending && <p role="status">Import de l’image en cours…</p>}
        <Notice error={save.error ?? upload.error} />
      </form>
      {confirmation === "category" && category && <ConfirmDialog title="Supprimer la catégorie"
        description={`Supprimer « ${category.name} » ? Pour une catégorie utilisée, désactivez-la ou déplacez ses produits.`}
        action="Supprimer" destructive onClose={() => setConfirmation(null)}
        onConfirm={() => remove.mutateAsync(category.id)} />}
      {confirmation === "image" && staged && <ConfirmDialog title="Supprimer le fichier importé"
        description="Ce fichier sera supprimé de la bibliothèque." action="Supprimer" destructive
        onClose={() => setConfirmation(null)} onConfirm={() => deleteStaged.mutateAsync(staged)} />}
    </AdminDialog>
  );
}
