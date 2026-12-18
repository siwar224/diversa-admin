"use client";

import { useQuery } from "@tanstack/react-query";
import { Info } from "lucide-react";
import { useId, useState } from "react";
import { adminGet, type AdminBody, type AdminResponse } from "@/lib/api/admin";
import { formText } from "@/lib/admin-format";

export type Product = AdminResponse<"/api/v1/admin/products/{id}">["data"];
export type Variant = Product["variants"][number];
type VariantInput = AdminBody<"/api/v1/admin/products/{id}/variants", "post">;

export function VariantGuide() {
  const titleId = useId();
  return (
    <aside className="variant-guide" aria-labelledby={titleId}>
      <span className="variant-guide-icon"><Info size={17} aria-hidden="true" /></span>
      <div className="min-w-0">
        <p className="variant-guide-title" id={titleId}>Variantes et références</p>
        <dl>
          <div>
            <dt>Variante</dt>
            <dd>Une combinaison d’options, comme un modèle et une couleur. Chaque variante a son prix et son stock.</dd>
          </div>
          <div>
            <dt>SKU</dt>
            <dd>La référence unique qui identifie la variante dans le stock.</dd>
          </div>
        </dl>
      </div>
    </aside>
  );
}

export function CategoryField({ initial = "", required = false }: { initial?: string; required?: boolean }) {
  const [search, setSearch] = useState("");
  const [selection, setSelection] = useState(initial);
  const options = useQuery({
    queryKey: ["admin", "category-options", search],
    queryFn: ({ signal }) => adminGet("/api/v1/admin/categories", { filters: { q: search.trim(), limit: "50" }, signal }),
  });
  const items = options.data?.data ?? [];
  const missingSelection = !!selection && !items.some(({ id }) => id === selection);
  const selected = useQuery({
    queryKey: ["admin", "category", selection],
    queryFn: ({ signal }) => adminGet("/api/v1/admin/categories/{id}", { id: selection, signal }),
    enabled: missingSelection,
  });
  return (
    <div className="category-field">
      <label>Rechercher une catégorie<input type="search" maxLength={100} value={search}
        onChange={(event) => setSearch(event.target.value)} /></label>
      <label>Catégorie<select name="categoryId" required={required} value={selection}
        onChange={(event) => setSelection(event.target.value)}>
        <option value="">{required ? "Sélectionner" : "Toutes"}</option>
        {missingSelection && <option value={selection}>{selected.data?.data.name ?? "Catégorie sélectionnée"}</option>}
        {items.map((category) => <option key={category.id} value={category.id}
          disabled={required && !category.isActive && category.id !== selection}>
          {category.name}{category.isActive ? "" : " (inactive)"}
        </option>)}
      </select></label>
      {options.isError && <p role="alert" className="form-error">Impossible de charger les catégories.</p>}
    </div>
  );
}

export function readVariant(data: FormData, suffix = ""): VariantInput {
  const amount = formText(data, `price${suffix}`).replace(",", ".");
  if (!/^\d{1,7}(\.\d{1,3})?$/.test(amount)) {
    throw new Error("Saisissez un prix en TND avec trois décimales au maximum.");
  }
  const [whole, fraction = ""] = amount.split(".");
  const priceMillimes = Number(whole) * 1000 + Number(fraction.padEnd(3, "0"));
  if (priceMillimes > 2147483647) throw new Error("Le prix dépasse le montant maximal accepté.");

  const lines = formText(data, `attributes${suffix}`).split("\n").map((line) => line.trim()).filter(Boolean);
  const entries: Array<[string, string]> = [];
  const seen = new Set<string>();
  if (lines.length > 6) throw new Error("Une variante accepte jusqu’à six options.");
  for (const line of lines) {
    const colon = line.indexOf(":");
    const key = line.slice(0, colon).trim();
    const value = line.slice(colon + 1).trim();
    const normalized = key.normalize("NFKC").replace(/\s+/g, " ").toLowerCase();
    if (colon < 0 || !/^[\p{L}\p{N} _-]{1,40}$/u.test(key) || !value || value.length > 60
      || seen.has(normalized) || ["__proto__", "constructor", "prototype"].includes(normalized)) {
      throw new Error("Utilisez une ligne par option au format Nom: Valeur, avec des noms distincts.");
    }
    entries.push([key, value]);
    seen.add(normalized);
  }
  return {
    sku: formText(data, `sku${suffix}`), priceMillimes,
    attributes: Object.fromEntries(entries), isActive: data.has(`active${suffix}`),
  };
}

export function VariantFields({ variant, suffix = "" }: { variant?: Variant; suffix?: string }) {
  const helpId = useId();
  const price = variant === undefined ? undefined
    : `${Math.floor(variant.priceMillimes / 1000)},${String(variant.priceMillimes % 1000).padStart(3, "0")}`;
  const options = Object.entries(variant?.attributes ?? {})
    .filter((entry): entry is [string, string] => typeof entry[1] === "string")
    .map(([name, value]) => `${name}: ${value}`).join("\n");

  return (
    <>
      <div className="form-grid">
        <div className="min-w-0">
          <label>SKU (référence de stock)<input name={`sku${suffix}`} required maxLength={64}
            pattern="[a-zA-Z0-9._\-]+" defaultValue={variant?.sku} aria-describedby={`${helpId}-sku`} /></label>
          <div className="field-guide" id={`${helpId}-sku`}>
            <p>Utilisez un code unique, sans espaces.</p>
            <div className="field-guide-example">
              <span>Exemple</span><code>COQUE-IP15-NOIR</code>
            </div>
          </div>
        </div>
        <label>Prix (TND)<input name={`price${suffix}`} required inputMode="decimal" maxLength={11}
          defaultValue={price} /></label>
      </div>
      <div className="w-full">
        <label>Options de la variante
          <textarea name={`attributes${suffix}`} rows={3} maxLength={650} defaultValue={options}
            aria-describedby={`${helpId}-options`} />
        </label>
        <div className="field-guide" id={`${helpId}-options`}>
          <p>Saisissez une option par ligne. Gardez les mêmes noms d’options pour les variantes actives.</p>
          <div className="field-guide-example">
            <span>Exemple</span>
            <code>Modèle: iPhone 15<br />Couleur: Noir</code>
          </div>
          <p>Pour une variante standard, laissez ce champ vide.</p>
        </div>
      </div>
      <label className="check-field"><input name={`active${suffix}`} type="checkbox"
        defaultChecked={variant?.isActive ?? true} /> Variante active</label>
    </>
  );
}
