"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Search, Loader2, ImageOff, Plus, Check } from "lucide-react";

export type PickerProduct = {
  id: string;
  title: string;
  sku: string | null;
  type: string;
  author: string | null;
  price: number; // paise
  inStock: boolean;
  image: string | null;
  variants: { id: string; label: string; stock: number; price: number | null }[];
};

const thumb = (url: string) => url.replace("/image/upload/", "/image/upload/w_80,h_80,c_pad,b_white,f_auto,q_auto/");

/** Search by name or SKU, pick from tiles with a tiny photo. Staff panels only. */
export default function ProductPicker({
  onPick,
  type,
  addedIds = [],
  placeholder = "Search by name or SKU…",
  className = "",
}: {
  onPick: (product: PickerProduct) => void;
  type?: "book" | "other";
  /** shown as already added and not selectable */
  addedIds?: string[];
  placeholder?: string;
  className?: string;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<PickerProduct[]>([]);
  const [status, setStatus] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const q = query.trim();
    if (!q) return;
    const ctrl = new AbortController();
    const t = setTimeout(() => {
      setStatus("loading");
      fetch(`/api/desk/products/search?q=${encodeURIComponent(q)}${type ? `&type=${type}` : ""}`, { signal: ctrl.signal })
        .then((r) => (r.ok ? r.json() : Promise.reject(r)))
        .then((d) => { setResults(d.products); setStatus("done"); })
        .catch(() => { if (!ctrl.signal.aborted) setStatus("error"); });
    }, 250);
    return () => { clearTimeout(t); ctrl.abort(); };
  }, [query, type]);

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  function pick(p: PickerProduct) {
    onPick(p);
    setQuery("");
    setResults([]);
    setStatus("idle");
    setOpen(false);
  }

  return (
    <div ref={ref} className={`relative ${className}`}>
      <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-on-dark-soft" />
      <input
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
          if (!e.target.value.trim()) { setResults([]); setStatus("idle"); }
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === "Escape") setOpen(false);
          if (e.key === "Enter" && status === "done") {
            const first = results.find((p) => !addedIds.includes(p.id));
            if (first) pick(first);
          }
        }}
        aria-label="Search products by name or SKU"
        placeholder={placeholder}
        className="w-full h-10 pl-9 pr-8 text-sm bg-surface-dark-elevated border border-white/10 rounded-md text-on-dark placeholder:text-on-dark-soft focus:outline-none focus:border-primary"
      />
      {status === "loading" && <Loader2 size={13} className="absolute right-3 top-1/2 -translate-y-1/2 animate-spin text-on-dark-soft" />}
      {open && query.trim() && status !== "idle" && (
        <div className="absolute right-0 z-30 mt-1 w-full min-w-[20rem] max-h-80 overflow-y-auto p-1 bg-surface-dark-elevated border border-white/10 rounded-md shadow-lg">
          {status === "error" && <p className="px-3 py-2 text-sm text-error">Search failed. Try again.</p>}
          {status === "done" && results.length === 0 && <p className="px-3 py-2 text-sm text-on-dark-soft">No products found.</p>}
          {results.map((p) => {
            const added = addedIds.includes(p.id);
            return (
              <button
                key={p.id}
                type="button"
                disabled={added}
                onClick={() => pick(p)}
                className="w-full flex items-center gap-3 px-2 py-1.5 rounded text-left hover:bg-white/5 transition-colors disabled:opacity-50"
              >
                <span className="w-9 h-9 shrink-0 rounded bg-surface-dark border border-white/10 overflow-hidden flex items-center justify-center">
                  {p.image ? (
                    <Image src={thumb(p.image)} alt="" width={36} height={36} unoptimized className="w-full h-full object-contain" />
                  ) : (
                    <ImageOff size={14} className="text-on-dark-soft" aria-label="No photo" />
                  )}
                </span>
                <span className="flex-1 min-w-0">
                  <span className="block text-sm text-on-dark truncate">{p.title}</span>
                  <span className="block text-[11px] text-on-dark-soft truncate">
                    <span className="font-mono">{p.sku}</span> · <span className="capitalize">{p.type}</span> · ₹{p.price / 100}
                  </span>
                </span>
                {added ? <Check size={13} className="text-success shrink-0" /> : <Plus size={13} className="text-primary shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
