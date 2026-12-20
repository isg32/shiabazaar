"use client";

import { Trash2 } from "lucide-react";
import ProductPicker, { type PickerProduct } from "@/components/shared/ProductPicker";

export type CatalogVariant = { id: string; label: string; stock: number; price?: number }; // price in rupees

export type SaleLine = {
  key: string;
  productId: string;
  productTitle: string;
  variantId: string | null;
  variants: CatalogVariant[];
  qty: number;
  mrp: number; // rupees, catalogue price
  unitPrice: number; // rupees, selling price after line discount
};

const round2 = (n: number) => Math.round(n * 100) / 100;
/** Line discount as a % of MRP, for display. */
export const lineDiscountPct = (l: Pick<SaleLine, "mrp" | "unitPrice">) =>
  l.mrp > 0 ? round2((1 - l.unitPrice / l.mrp) * 100) : 0;

let seq = 0;
export const nextLineKey = () => `l${++seq}`;

/** Product search + editable line-items table (MRP, line discount, unit price). */
export default function LineEditor({
  lines,
  onChange,
}: {
  lines: SaleLine[];
  onChange: (lines: SaleLine[]) => void;
}) {
  function addProduct(p: PickerProduct) {
    // Picker prices are paise; sale lines work in rupees.
    const variants = p.variants.map((v) => ({ ...v, price: v.price != null ? v.price / 100 : undefined }));
    const first = variants[0] ?? null;
    const price = first?.price ?? p.price / 100;
    onChange([
      ...lines,
      {
        key: nextLineKey(),
        productId: p.id,
        productTitle: p.title,
        variantId: first?.id ?? null,
        variants,
        qty: 1,
        mrp: price,
        unitPrice: price,
      },
    ]);
  }

  function updateLine(key: string, patch: Partial<SaleLine>) {
    onChange(lines.map((l) => (l.key === key ? { ...l, ...patch } : l)));
  }
  function removeLine(key: string) {
    onChange(lines.filter((l) => l.key !== key));
  }
  function pickVariant(key: string, variantId: string) {
    onChange(
      lines.map((l) => {
        if (l.key !== key) return l;
        const v = l.variants.find((v) => v.id === variantId);
        const price = v?.price ?? l.mrp;
        return { ...l, variantId, mrp: price, unitPrice: price };
      }),
    );
  }

  return (
    <>
      <ProductPicker onPick={addProduct} placeholder="Add a product: name or SKU…" className="mb-5" />

      <div className="bg-surface-dark-elevated rounded-xl border border-white/8 overflow-hidden mb-4">
        {lines.length === 0 ? (
          <p className="text-sm text-on-dark-soft text-center py-8">No items yet — search above to add.</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/8">
                {["Item", "Qty", "MRP ₹", "Disc %", "Unit ₹", "Total", ""].map((h) => (
                  <th key={h} className="px-4 py-2.5 text-left text-xs font-medium text-on-dark-soft uppercase tracking-wide">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {lines.map((l, i) => (
                <tr key={l.key} className={i < lines.length - 1 ? "border-b border-white/8" : ""}>
                  <td className="px-4 py-2.5">
                    <p className="text-on-dark">{l.productTitle}</p>
                    {l.variants.length > 0 && (
                      <select
                        value={l.variantId ?? ""}
                        onChange={(e) => pickVariant(l.key, e.target.value)}
                        className="mt-1 h-7 px-1.5 text-xs bg-surface-dark border border-white/20 rounded text-on-dark focus:outline-none focus:border-primary"
                      >
                        {l.variants.map((v) => (
                          <option key={v.id} value={v.id}>{v.label} ({v.stock} in stock)</option>
                        ))}
                      </select>
                    )}
                  </td>
                  <td className="px-4 py-2.5">
                    <input
                      type="number" min={1} value={l.qty}
                      onChange={(e) => updateLine(l.key, { qty: Math.max(1, Math.trunc(Number(e.target.value) || 1)) })}
                      className="w-16 h-8 px-1.5 text-sm bg-surface-dark border border-white/20 rounded text-on-dark focus:outline-none focus:border-primary"
                    />
                  </td>
                  <td className="px-4 py-2.5 text-on-dark-soft">{l.mrp.toFixed(2)}</td>
                  <td className="px-4 py-2.5">
                    <input
                      type="number" min={0} max={100} step="0.01" value={lineDiscountPct(l)}
                      aria-label="Line discount percent"
                      onChange={(e) => {
                        const pct = Math.min(100, Math.max(0, Number(e.target.value) || 0));
                        updateLine(l.key, { unitPrice: round2(l.mrp * (1 - pct / 100)) });
                      }}
                      className="w-16 h-8 px-1.5 text-sm bg-surface-dark border border-white/20 rounded text-on-dark focus:outline-none focus:border-primary"
                    />
                  </td>
                  <td className="px-4 py-2.5">
                    <input
                      type="number" min={0} step="0.01" value={l.unitPrice} aria-label="Unit price"
                      onChange={(e) => updateLine(l.key, { unitPrice: Math.max(0, Number(e.target.value) || 0) })}
                      className="w-24 h-8 px-1.5 text-sm bg-surface-dark border border-white/20 rounded text-on-dark focus:outline-none focus:border-primary"
                    />
                  </td>
                  <td className="px-4 py-2.5 text-on-dark font-medium">₹{(l.unitPrice * l.qty).toFixed(2)}</td>
                  <td className="px-4 py-2.5">
                    <button onClick={() => removeLine(l.key)} className="text-on-dark-soft hover:text-error transition-colors">
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

    </>
  );
}
