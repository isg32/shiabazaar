import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireClerk } from "@/lib/staff-guard";
import { productSearchWhere } from "@/lib/product-search";

/** Staff product picker: name or SKU search. Includes products hidden from the store. */
export async function GET(req: NextRequest) {
  const guard = await requireClerk();
  if (guard) return guard.error;

  const params = req.nextUrl.searchParams;
  const q = params.get("q")?.trim() ?? "";
  if (!q) return NextResponse.json({ products: [] });
  const type = params.get("type"); // "book" | "other" | null

  const rows = await db.product.findMany({
    where: {
      AND: [
        productSearchWhere(q),
        type === "book" ? { type: "book" } : type === "other" ? { type: { not: "book" } } : {},
      ],
    },
    orderBy: { title: "asc" },
    take: 20,
    select: {
      id: true, title: true, sku: true, type: true, author: true, price: true, inStock: true,
      variants: { select: { id: true, label: true, stock: true, price: true } },
      images: { orderBy: [{ isCover: "desc" }, { position: "asc" }], take: 1, select: { url: true } },
    },
  });

  // Prices stay in paise.
  return NextResponse.json({
    products: rows.map(({ images, ...p }) => ({ ...p, image: images[0]?.url ?? null })),
  });
}
