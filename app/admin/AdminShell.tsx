"use client";

import { useRouter } from "next/navigation";
import {
  LayoutDashboard, Package, ShoppingBag, Warehouse,
  Tag, Users, Image, Home, RotateCcw, FolderOpen, BookOpen, Upload, Truck, ClipboardList, BarChart3, Layers, ListChecks,
} from "lucide-react";
import { signOut as authSignOut } from "@/lib/auth/session";
import DashboardShell, { type NavGroup } from "@/components/layout/DashboardShell";
import type { PanelTheme } from "@/lib/panel-theme-shared";

const groups: NavGroup[] = [
  {
    label: null,
    items: [
      { href: "/admin", label: "Dashboard", Icon: LayoutDashboard },
    ],
  },
  {
    label: "Catalog",
    items: [
      { href: "/admin/books",      label: "Books",      Icon: BookOpen   },
      { href: "/admin/products",   label: "Products",   Icon: Package    },
      { href: "/admin/categories", label: "Categories", Icon: FolderOpen },
      { href: "/admin/inventory",  label: "Inventory",  Icon: Warehouse  },
      { href: "/admin/review",     label: "Fix list",   Icon: ListChecks },
    ],
  },
  {
    label: "Commerce",
    items: [
      { href: "/admin/orders",   label: "Orders",   Icon: ShoppingBag },
      { href: "/admin/returns",  label: "Returns",  Icon: RotateCcw   },
      { href: "/admin/coupons",  label: "Coupons",  Icon: Tag         },
      { href: "/admin/shipping", label: "Shipping", Icon: Truck       },
    ],
  },
  {
    label: "Users",
    items: [
      { href: "/admin/users", label: "Users", Icon: Users },
    ],
  },
  {
    label: "Content",
    items: [
      { href: "/admin/homepage", label: "Homepage", Icon: Home  },
      { href: "/admin/images",   label: "Images",   Icon: Image },
    ],
  },
  {
    label: "Data",
    items: [
      { href: "/admin/import", label: "Import / Export", Icon: Upload },
    ],
  },
  {
    label: "Staff areas",
    items: [
      { href: "/desk", label: "Sales Desk", Icon: ClipboardList },
      { href: "/dashboard", label: "Business Dashboard", Icon: BarChart3 },
      { href: "/desk/review", label: "Review products", Icon: Layers },
    ],
  },
];

export default function AdminShell({ children, theme }: { children: React.ReactNode; theme: PanelTheme }) {
  const router = useRouter();

  async function signOut() {
    await authSignOut();
    router.push("/");
  }

  return (
    <DashboardShell groups={groups} badge="Admin" activeBase="/admin" onSignOut={signOut} theme={theme}>
      {children}
    </DashboardShell>
  );
}
