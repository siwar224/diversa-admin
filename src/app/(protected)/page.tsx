import { DashboardView } from "@/components/dashboard-view";
import { verifyOwner } from "@/lib/api/owner";

export const metadata = { title: "Tableau de bord" };

export default async function DashboardPage() {
  await verifyOwner();
  return <DashboardView />;
}
