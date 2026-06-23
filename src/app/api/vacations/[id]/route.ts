import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { vacations } from "@/db/schema";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

const VALID_STATUSES = new Set(["مجدولة", "جارية", "منتهية"]);

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const vacationId = Number(id);

    if (!Number.isInteger(vacationId) || vacationId <= 0) {
      return NextResponse.json({ error: "Invalid vacation id" }, { status: 400 });
    }

    const body = await req.json();
    const status = typeof body.status === "string" ? body.status : "";

    if (!VALID_STATUSES.has(status)) {
      return NextResponse.json({ error: "Invalid vacation status" }, { status: 400 });
    }

    const result = await db
      .update(vacations)
      .set({ status })
      .where(eq(vacations.id, vacationId))
      .returning();

    if (result.length === 0) {
      return NextResponse.json({ error: "Vacation not found" }, { status: 404 });
    }

    return NextResponse.json(result[0]);
  } catch (error) {
    console.error("Vacations PUT error:", error);
    return NextResponse.json({ error: "Failed to update vacation" }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const vacationId = Number(id);

    if (!Number.isInteger(vacationId) || vacationId <= 0) {
      return NextResponse.json({ error: "Invalid vacation id" }, { status: 400 });
    }

    const deleted = await db.delete(vacations).where(eq(vacations.id, vacationId)).returning();

    if (deleted.length === 0) {
      return NextResponse.json({ error: "Vacation not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Vacations DELETE error:", error);
    return NextResponse.json({ error: "Failed to delete vacation" }, { status: 500 });
  }
}
