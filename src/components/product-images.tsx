"use client";

import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { AdminDialog, ConfirmDialog, DialogCancel } from "@/components/admin-dialog";
import { Empty, Notice, Panel, useRefreshAdmin } from "@/components/admin-ui";
import type { Product } from "@/components/catalog-fields";
import { MediaPreview } from "@/components/media-preview";
import { adminDelete, adminWrite, uploadMedia, type AdminBody } from "@/lib/api/admin";

type Gallery = AdminBody<"/api/v1/admin/products/{id}/images", "patch">["images"];

export function ProductImages({ product }: { product: Product }) {
  const refresh = useRefreshAdmin();
  const saved = product.images.map(({ mediaAssetId, altText }) => ({ mediaAssetId, altText }));
  const [draft, setDraft] = useState<Gallery | null>(null);
  const [removed, setRemoved] = useState<string[]>([]);
  const [uploaded, setUploaded] = useState<string[]>([]);
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const images = draft ?? saved;
  const editable = product.status !== "ARCHIVED";

  const upload = useMutation({
    mutationFn: uploadMedia,
    onSuccess: ({ data }) => {
      setUploaded((current) => [...current, data.id]);
      setDraft([...images, { mediaAssetId: data.id, altText: "" }]);
    },
  });
  const save = useMutation({
    mutationFn: (items: Gallery) => adminWrite("patch", "/api/v1/admin/products/{id}/images", { images: items }, product.id),
    onSuccess: async ({ data }) => {
      const attached = new Set(data.images.map((image) => image.mediaAssetId));
      setUploaded((current) => current.filter((id) => !attached.has(id)));
      await refresh();
      setDraft(null);
    },
  });
  const remove = useMutation({
    mutationFn: (id: string) => adminDelete("/api/v1/admin/media/{id}", id),
    onSuccess: (_, id) => setRemoved((current) => current.filter((item) => item !== id)),
  });
  const busy = upload.isPending || save.isPending || remove.isPending;
  const detached = removed.filter((id) => !saved.some((image) => image.mediaAssetId === id));

  function close() {
    setRemoved((current) => [...new Set([...current, ...uploaded])]);
    setUploaded([]);
    setDraft(null);
    setEditing(false);
  }

  function move(index: number, direction: number) {
    const target = index + direction;
    if (target < 0 || target >= images.length) return;
    const reordered = [...images];
    [reordered[index], reordered[target]] = [reordered[target], reordered[index]];
    setDraft(reordered);
  }

  return (
    <Panel title="Images du produit">
      {saved.length ? <ul className="flex flex-wrap gap-3">
        {saved.map((image, index) => <li key={image.mediaAssetId}>
          <MediaPreview id={image.mediaAssetId} alt={image.altText} size={88} />
          {index === 0 && <span className="muted">Couverture</span>}
        </li>)}
      </ul> : <Empty>Aucune image liée.</Empty>}
      {editable && <button className="button button-outline mt-3" type="button"
        onClick={() => setEditing(true)}>Gérer les images</button>}
      {editing && editable && <AdminDialog title="Gérer les images" onClose={close} busy={busy} wide>
      <form className="management-form" onSubmit={(event) => {
        event.preventDefault();
        save.mutate(images.map((image) => ({ ...image, altText: image.altText.trim() })));
      }}>
        <fieldset disabled={!editable || busy}>
          {images.length ? <ol className="image-list">
            {images.map((image, index) => (
              <li key={image.mediaAssetId}>
                <MediaPreview id={image.mediaAssetId} alt={image.altText} size={88} />
                <div className="image-details">
                  {index === 0 && <p className="muted">Image de couverture</p>}
                  <label>Texte alternatif<input required value={image.altText} maxLength={240}
                    onChange={(event) => setDraft(images.map((item, position) =>
                      position === index ? { ...item, altText: event.target.value } : item))} /></label>
                  {editable && <div className="action-row">
                    <button type="button" className="button button-outline" disabled={index === 0}
                      aria-label={`Avancer l’image ${index + 1}`} onClick={() => move(index, -1)}>Avancer</button>
                    <button type="button" className="button button-outline" disabled={index === images.length - 1}
                      aria-label={`Reculer l’image ${index + 1}`} onClick={() => move(index, 1)}>Reculer</button>
                    <button type="button" className="button button-outline" onClick={() => {
                      setDraft(images.filter((item) => item.mediaAssetId !== image.mediaAssetId));
                      setRemoved((current) => [...new Set([...current, image.mediaAssetId])]);
                    }}>Retirer</button>
                  </div>}
                </div>
              </li>
            ))}
          </ol> : <Empty>Aucune image liée.</Empty>}
          {editable && (
            <>
              {images.length < 20 && <label>Importer une image<input type="file" accept="image/jpeg,image/png,image/webp"
                onChange={(event) => {
                  const file = event.currentTarget.files?.[0];
                  if (file) upload.mutate(file);
                  event.currentTarget.value = "";
                }} /></label>}
              <div className="dialog-actions">
                <DialogCancel>{draft ? "Annuler" : "Fermer"}</DialogCancel>
                <button type="submit" className="button button-primary" disabled={!draft || images.some((image) => !image.altText.trim())}>
                  {save.isPending ? "Enregistrement…" : "Enregistrer les images"}
                </button>
              </div>
            </>
          )}
        </fieldset>
      </form>
      {upload.isPending && <p className="muted mt-3" role="status">Import de l’image en cours…</p>}
      <Notice error={upload.error ?? save.error}
        success={save.isSuccess && !draft ? "Images enregistrées." : undefined} />
      {!!detached.length && (
        <div className="management-stack mt-4">
          <h3>Fichiers détachés</h3>
          {detached.map((id) => (
            <div key={id} className="action-row">
              <MediaPreview id={id} size={44} />
              <button type="button" className="button button-danger" disabled={busy}
                onClick={() => setDeleting(id)}>
                Supprimer le fichier
              </button>
            </div>
          ))}
        </div>
      )}
      {deleting && <ConfirmDialog title="Supprimer le fichier détaché"
        description="Ce fichier sera supprimé définitivement." action="Supprimer" destructive
        onClose={() => setDeleting(null)} onConfirm={() => remove.mutateAsync(deleting)} />}
      </AdminDialog>}
    </Panel>
  );
}
