import { OrdersView } from "@/components/orders-view";
import { verifyOwner } from "@/lib/api/owner";

export const metadata = { title: "Commandes" };

export default async function OrdersPage() {
  await verifyOwner();
  return <OrdersView />;
}
