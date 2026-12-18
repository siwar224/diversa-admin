import { OrderDetailView } from "@/components/orders-view";
import { verifyOwner } from "@/lib/api/owner";

export const metadata = { title: "Détail de la commande" };

export default async function OrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await verifyOwner();
  const { id } = await params;
  return <OrderDetailView id={id} />;
}
