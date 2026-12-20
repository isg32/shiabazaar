import { NextRequest, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/admin-guard";

export async function GET() {
  const guard = await requireAdmin();
  if (guard) return guard.error;

  const [settings, imageless] = await Promise.all([
    db.businessSettings.findUnique({ where: { id: 1 }, select: { hideImagelessProducts: true } }),
    db.product.count({ where: { images: { none: {} } } }),
  ]);
  return NextResponse.json({ hideImageless: settings?.hideImagelessProducts ?? false, imageless });
}

export async function PATCH(req: NextRequest) {
  const guard = await requireAdmin();
  if (guard) return guard.error;

  const { hideImageless } = await req.json();
  if (typeof hideImageless !== "boolean") {
    return NextResponse.json({ error: "hideImageless must be true or false" }, { status: 400 });
  }
  await db.businessSettings.upsert({
    where: { id: 1 },
    create: { id: 1, hideImagelessProducts: hideImageless },
    update: { hideImagelessProducts: hideImageless },
  });
  revalidateTag("products", "max");
  revalidateTag("homepage", "max");
  return NextResponse.json({ hideImageless });
}
