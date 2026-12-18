"use client";

import {
  Boxes, ClipboardList, LayoutDashboard, Package, ShoppingBag, Tags,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const sections = [
  { href: "/", label: "Tableau de bord", icon: LayoutDashboard },
  { href: "/produits", label: "Produits", icon: Package },
  { href: "/categories", label: "Catégories", icon: Tags },
  { href: "/stocks", label: "Stocks", icon: Boxes },
  { href: "/commandes", label: "Commandes", icon: ShoppingBag },
  { href: "/journal", label: "Journal", icon: ClipboardList },
];

export function Brand() {
  return (
    <div className="brand">
      <span className="brand-mark" aria-hidden="true">D</span>
      <div>
        <p className="brand-name">DIVERSA</p>
        <p className="brand-caption">Administration</p>
      </div>
    </div>
  );
}

export function AdminNavigation({
  onNavigate,
  label,
}: {
  onNavigate?: () => void;
  label: string;
}) {
  const pathname = usePathname();
  return (
    <nav aria-label={label} className="navigation">
      <ul>
        {sections.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || (href !== "/" && pathname.startsWith(href + "/"));
          return (
            <li key={href}>
              <Link className={`nav-item${active ? " nav-active" : ""}`} href={href}
                aria-current={active ? "page" : undefined} onClick={onNavigate}>
                <Icon size={19} aria-hidden="true" />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
