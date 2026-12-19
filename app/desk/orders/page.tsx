"use client";

import { useState, useMemo, useEffect } from "react";
import { Search, Loader2, Info } from "lucide-react";

type Item = { id: string; title: string; qty: number; price: number };
type Order = {
  id: string;
  channel: "online" | "offline";
  buyerType: "individual" | "school" | "vendor";
  status: string;
  total: number;
  createdAt: string;
  user: { name: string | null; email: string } | null;
  address: { name: string; phone: string } | null;
  customer: { name: string | null; phone: string } | null;
  school: { name: string; code: string | null } | null;
  vendor: { name: string; code: string | null } | null;
  items: Item[];
};

const CHANNEL_TABS = [
  { key: "all", label: "All orders" },
  { key: "online", label: "Online" },
  { key: "offline", label: "In-store" },
] as const;
type ChannelTab = (typeof CHANNEL_TABS)[number]["key"];

/** Who the order is for + a secondary line, across both channels. */
function buyerOf(o: Order): { name: string; sub: string | null } {
  if (o.school) return { name: o.school.name, sub: o.school.code ?? "School" };
  if (o.vendor) return { name: o.vendor.name, sub: o.vendor.code ?? "Vendor" };
  if (o.channel === "offline") {
    return { name: o.customer?.name || "Walk-in customer", sub: o.customer?.phone ?? null };
  }
  return { name: o.user?.name ?? o.address?.name ?? o.user?.email ?? "Guest", sub: o.user?.email ?? null };
}

const STATUS_COLOR: Record<string, string> = {
  delivered:  "text-success",
  shipped:    "text-accent-amber",
  processing: "text-on-dark-soft",
  pending:    "text-on-dark-soft",
  cancelled:  "text-error",
};

export default function DeskOrders() {
  const [orders,  setOrders]  = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [query,   setQuery]   = useState("");
  const [tab,     setTab]     = useState<ChannelTab>("all");

  useEffect(() => {
    let live = true;
    fetch(`/api/desk/orders${tab === "all" ? "" : `?channel=${tab}`}`)
      .then(r => r.json())
      .then(d => { if (live) { setOrders(d.orders ?? []); setLoading(false); } });
    return () => { live = false; };
  }, [tab]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return orders;
    return orders.filter(o => {
      const b = buyerOf(o);
      return o.id.toLowerCase().includes(q) || b.name.toLowerCase().includes(q) || (b.sub ?? "").toLowerCase().includes(q);
    });
  }, [orders, query]);

  return (
    <div className="px-8 py-8 text-on-dark">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-on-dark">Orders</h1>
        <p className="text-sm text-on-dark-soft mt-0.5">Online and in-store orders in one place (read-only)</p>
      </div>

      <div className="flex items-center gap-2 px-4 py-2.5 mb-5 bg-white/5 border border-white/8 rounded-lg">
        <Info size={14} className="text-on-dark-soft shrink-0" />
        <span className="text-xs text-on-dark-soft">Online orders are managed by the store admin; in-store sales, school and vendor issues are edited under Sales, Schools and Vendors. This view is for reference only.</span>
      </div>

      <div className="flex items-center gap-1 w-fit bg-surface-dark-elevated border border-white/8 rounded-md p-0.5 mb-4">
        {CHANNEL_TABS.map(t => (
          <button
            key={t.key}
            onClick={() => { if (t.key !== tab) { setLoading(true); setTab(t.key); } }}
            className={`px-3 h-7 text-xs font-medium rounded transition-colors ${tab === t.key ? "bg-white/10 text-on-dark" : "text-on-dark-soft hover:text-on-dark"}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="relative mb-5">
        <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-on-dark-soft" />
        <input
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder="Search by order ID, customer, school, vendor, phone or email…"
          className="w-full h-9 pl-9 pr-3 text-sm bg-surface-dark-elevated border border-white/10 rounded-md text-on-dark placeholder:text-on-dark-soft focus:outline-none focus:border-primary"
        />
      </div>

      <div className="bg-surface-dark-elevated rounded-xl border border-white/8 overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-16 gap-2 text-on-dark-soft">
            <Loader2 size={16} className="animate-spin" /> Loading…
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/8">
                {["Order", "Channel", "Customer", "Items", "Status", "Date", "Total"].map(h => (
                  <th key={h} className="px-5 py-3 text-left text-xs font-medium text-on-dark-soft uppercase tracking-wide">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={7} className="px-5 py-10 text-center text-sm text-on-dark-soft">
                  {orders.length === 0 ? "No orders yet." : "No orders match your search."}
                </td></tr>
              ) : filtered.map((o, i) => (
                <tr key={o.id} className={`hover:bg-white/3 transition-colors ${i < filtered.length - 1 ? "border-b border-white/8" : ""}`}>
                  <td className="px-5 py-3.5 font-mono text-xs text-on-dark-soft">#{o.id.slice(0, 8).toUpperCase()}</td>
                  <td className="px-5 py-3.5">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium ${o.channel === "online" ? "bg-accent-teal/15 text-accent-teal" : "bg-accent-amber/15 text-accent-amber"}`}>
                      {o.channel === "online" ? "Online" : "In-store"}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-on-dark">
                    {buyerOf(o).name}
                    {o.buyerType !== "individual" && <span className="ml-1.5 text-[10px] uppercase tracking-wide text-on-dark-soft">{o.buyerType}</span>}
                    {buyerOf(o).sub && <span className="block text-[11px] text-on-dark-soft">{buyerOf(o).sub}</span>}
                  </td>
                  <td className="px-5 py-3.5 text-xs text-on-dark-soft">{o.items.reduce((s, it) => s + it.qty, 0)}</td>
                  <td className={`px-5 py-3.5 text-xs font-medium capitalize ${STATUS_COLOR[o.status] ?? "text-on-dark-soft"}`}>{o.status}</td>
                  <td className="px-5 py-3.5 text-xs text-on-dark-soft">
                    {new Date(o.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                  </td>
                  <td className="px-5 py-3.5 text-on-dark font-medium">₹{(o.total / 100).toFixed(0)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <div className="px-5 py-3 border-t border-white/8">
          <span className="text-xs text-on-dark-soft">Showing {filtered.length} of {orders.length} orders</span>
        </div>
      </div>
    </div>
  );
}
