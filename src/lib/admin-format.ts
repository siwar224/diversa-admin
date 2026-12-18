const integers = new Intl.NumberFormat("fr-TN", { maximumFractionDigits: 0 });
const dates = new Intl.DateTimeFormat("fr-FR", {
  dateStyle: "short", timeStyle: "short", timeZone: "UTC",
});

export function money(millimes: string | number) {
  const value = BigInt(millimes);
  const fraction = (value % 1000n).toString().padStart(3, "0");
  return `${integers.format(value / 1000n)},${fraction} TND`;
}

export function dateTime(value: string) {
  return dates.format(new Date(value));
}

const labels: Record<string, string> = {
  DRAFT: "Brouillon", ACTIVE: "Actif", ARCHIVED: "Archivé",
  PENDING: "En attente", CONFIRMED: "Confirmée", PROCESSING: "En préparation",
  SHIPPED: "Expédiée", DELIVERED: "Livrée", CANCELLED: "Annulée",
  Category: "Catégorie", Product: "Produit", ProductVariant: "Variante",
  StockMovement: "Mouvement de stock", Order: "Commande", MediaAsset: "Média",
};

export function label(value: string) {
  return labels[value] ?? value;
}

export function formText(data: FormData, key: string): string {
  const value = data.get(key);
  return typeof value === "string" ? value.trim() : "";
}
