import { AuditView } from "@/components/audit-view";
import { verifyOwner } from "@/lib/api/owner";

export const metadata = { title: "Journal" };

export default async function AuditPage() {
  await verifyOwner();
  return <AuditView />;
}
