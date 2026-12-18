import { ProductsView } from "@/components/products-view";
import { verifyOwner } from "@/lib/api/owner";

export const metadata = { title: "Produits" };

export default async function ProductsPage({ searchParams }: { searchParams: Promise<{ ajouter?: string }> }) {
  await verifyOwner();
  const startCreating = (await searchParams).ajouter === "1";
  return <ProductsView key={startCreating ? "creation" : "list"} startCreating={startCreating} />;
}
