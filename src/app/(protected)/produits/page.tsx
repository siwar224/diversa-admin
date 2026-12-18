import { ProductsView } from "@/components/products-view";
import { verifyOwner } from "@/lib/api/owner";

export const metadata = { title: "Produits" };

export default async function ProductsPage() {
  await verifyOwner();
  return <ProductsView />;
}
