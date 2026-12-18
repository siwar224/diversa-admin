import type { ReactNode } from "react";
import { AdminNavigation, Brand } from "@/components/admin-navigation";
import { MobileNavigation } from "@/components/mobile-navigation";
import { OwnerControls } from "@/components/owner-controls";
import { verifyOwner } from "@/lib/api/owner";

export default async function ProtectedLayout({ children }: { children: ReactNode }) {
  await verifyOwner();
  return (
    <>
      <a className="skip-link" href="#contenu">Aller au contenu</a>
      <div className="admin-layout">
        <aside className="sidebar">
          <Brand />
          <AdminNavigation label="Navigation principale" />
        </aside>
        <div className="workspace">
          <header className="topbar">
            <div className="flex items-center gap-3">
              <MobileNavigation />
              <span className="topbar-label">Espace propriétaire</span>
            </div>
            <OwnerControls />
          </header>
          <main className="admin-main" id="contenu" tabIndex={-1}>
            {children}
          </main>
        </div>
      </div>
    </>
  );
}
