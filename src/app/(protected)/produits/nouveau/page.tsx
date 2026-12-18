import { redirect } from "next/navigation";
import { verifyOwner } from "@/lib/api/owner";

export const metadata = { title: "Nouveau produit" };

export default async function NewProductPage() {
  await verifyOwner();
  redirect("/produits?ajouter=1");
}
