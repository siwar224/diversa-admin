import { ProductDetailView } from "@/components/product-editor";
import { verifyOwner } from "@/lib/api/owner";

export const metadata = { title: "Fiche produit" };

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  await verifyOwner();
  const { id } = await params;
  return <ProductDetailView id={id} />;
}
