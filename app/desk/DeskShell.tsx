"use client";

import { useRouter } from "next/navigation";
import { LayoutDashboard, ShoppingBag, School, Truck, Warehouse, ListOrdered, Layers } from "lucide-react";
import { signOut as authSignOut } from "@/lib/auth/session";
import DashboardShell, { type NavGroup } from "@/components/layout/DashboardShell";
import type { PanelTheme } from "@/lib/panel-theme-shared";

const groups: NavGroup[] = [
  {
    label: null,
    items: [
      { href: "/desk", label: "Overview", Icon: LayoutDashboard },
    ],
  },
  {
    label: "Offline",
    items: [
      { href: "/desk/sales", label: "Sales", Icon: ShoppingBag },
    ],
  },
  {
    label: "Schools",
    items: [
      { href: "/desk/schools", label: "Schools", Icon: School },
    ],
  },
  {
    label: "Vendors",
    items: [
      { href: "/desk/vendors", label: "Vendors", Icon: Truck },
    ],
  },
  {
    label: "Stock",
    items: [
      { href: "/desk/inventory", label: "Inventory", Icon: Warehouse },
      { href: "/desk/review", label: "Review products", Icon: Layers },
    ],
  },
  {
    label: "All orders",
    items: [
      { href: "/desk/orders", label: "Orders", Icon: ListOrdered },
    ],
  },
];

export default function DeskShell({ children, theme }: { children: React.ReactNode; theme: PanelTheme }) {
  const router = useRouter();

  async function signOut() {
    await authSignOut();
    router.push("/");
  }

  return (
    <DashboardShell groups={groups} badge="Sales Desk" activeBase="/desk" onSignOut={signOut} theme={theme}>
      {children}
    </DashboardShell>
  );
}
