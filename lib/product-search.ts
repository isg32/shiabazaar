import type { Prisma } from "@prisma/client";

/** Name or SKU. SKUs are forgiving: "SB-000155", "sb000155", "sb 155" and "155" all match. */
export function productSearchWhere(query: string): Prisma.ProductWhereInput {
  const q = query.trim();
  if (!q) return {};
  const or: Prisma.ProductWhereInput[] = [
    { title: { contains: q, mode: "insensitive" } },
    { author: { contains: q, mode: "insensitive" } },
    { sku: { contains: q, mode: "insensitive" } },
  ];
  const num = q.match(/^(?:sb[\s_-]*)?0*(\d{1,6})$/i)?.[1];
  if (num) or.push({ sku: `SB-${num.padStart(6, "0")}` });
  return { OR: or };
}
