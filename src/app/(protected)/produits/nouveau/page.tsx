import { NewProductView } from "@/components/product-editor";
import { verifyOwner } from "@/lib/api/owner";

export const metadata = { title: "Nouveau produit" };

export default async function NewProductPage() {
  await verifyOwner();
  return <NewProductView />;
}
