import type { Prisma } from "@prisma/client";
import { db } from "./db";

/**
 * Filter for storefront *lists* (not the product page, checkout or the Sales
 * Desk). When the admin toggle is on, products without a photo are left out.
 */
export async function listedWhere(): Promise<Prisma.ProductWhereInput> {
  const s = await db.businessSettings
    .findUnique({ where: { id: 1 }, select: { hideImagelessProducts: true } })
    .catch(() => null); // never take the store down over a display setting
  return s?.hideImagelessProducts ? { images: { some: {} } } : {};
}
