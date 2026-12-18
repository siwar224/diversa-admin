import { StockView } from "@/components/stock-view";
import { verifyOwner } from "@/lib/api/owner";

export const metadata = { title: "Stocks" };

export default async function StockPage() {
  await verifyOwner();
  return <StockView />;
}
