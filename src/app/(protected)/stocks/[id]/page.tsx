import { StockDetailView } from "@/components/stock-view";
import { verifyOwner } from "@/lib/api/owner";

export const metadata = { title: "Mouvements de stock" };

export default async function StockDetailPage({
  params, searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ produit?: string | string[] }>;
}) {
  await verifyOwner();
  const [{ id }, { produit }] = await Promise.all([params, searchParams]);
  return <StockDetailView id={id} productId={typeof produit === "string" ? produit : undefined} />;
}
