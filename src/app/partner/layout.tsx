import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getShopName } from "@/lib/get-shop";
import { DashboardShell } from "@/components/shared/dashboard-shell";

export default async function PartnerLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session || session.role !== "partner") redirect("/login");

  const shopName = await getShopName(session.shopId);

  return (
    <DashboardShell role="partner" name={session.name} shopName={shopName}>
      {children}
    </DashboardShell>
  );
}
