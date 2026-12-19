"use client";
import { usePathname } from "next/navigation";
export function NavOffset() {
  return usePathname() === "/" ? null : <div data-layout-nav className="h-16" />;
}
