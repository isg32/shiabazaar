import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireClerk } from "@/lib/staff-guard";
import type { Prisma } from "@prisma/client";

export const dynamic = "force-dynamic";

/**
 * Every order the Sales Desk can see: storefront (`online`) and Sales Desk
 * (`offline`: walk-in, school, vendor). `?channel=online|offline` narrows it;
 * the desk is the one staff area allowed to span both channels.
 */
export async function GET(req: NextRequest) {
  const guard = await requireClerk();
  if (guard) return guard.error;

  const channel = req.nextUrl.searchParams.get("channel");
  const where: Prisma.OrderWhereInput =
    channel === "online" || channel === "offline" ? { channel } : {};

  const orders = await db.order.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: 300,
    include: {
      items: { select: { id: true, title: true, qty: true, price: true } },
      user: { select: { name: true, email: true } },
      address: { select: { name: true, phone: true } },
      customer: { select: { name: true, phone: true } },
      school: { select: { name: true, code: true } },
      vendor: { select: { name: true, code: true } },
    },
  });
  return NextResponse.json({ orders });
}
