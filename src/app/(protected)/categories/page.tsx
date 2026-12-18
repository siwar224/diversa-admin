import { CategoriesView } from "@/components/categories-view";
import { verifyOwner } from "@/lib/api/owner";

export const metadata = { title: "Catégories" };

export default async function CategoriesPage() {
  await verifyOwner();
  return <CategoriesView />;
}
