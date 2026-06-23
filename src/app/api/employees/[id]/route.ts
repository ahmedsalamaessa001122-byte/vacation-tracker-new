import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { attendance, employees, vacations } from "@/db/schema";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

const VALID_CYCLE_TYPES = new Set(["fixed", "variable", "graduated"]);

function normalizeCycleType(value: unknown): "fixed" | "variable" | "graduated" {
  return typeof value === "string" && VALID_CYCLE_TYPES.has(value)
    ? (value as "fixed" | "variable" | "graduated")
    : "fixed";
}

function normalizeWorkCycle(value: unknown, cycleType: "fixed" | "variable" | "graduated") {
  if (cycleType === "variable") return 12;
  const parsed = Number(value);
  return [12, 18, 25].includes(parsed) ? parsed : 12;
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const employeeId = Number(id);

    if (!Number.isInteger(employeeId) || employeeId <= 0) {
      return NextResponse.json({ error: "Invalid employee id" }, { status: 400 });
    }

    const body = await req.json();
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const jobTitle = typeof body.jobTitle === "string" ? body.jobTitle.trim() : "";
    const phone = typeof body.phone === "string" ? body.phone.trim() : "";
    const cycleType = normalizeCycleType(body.cycleType);

    if (!name) {
      return NextResponse.json({ error: "Name is required" }, { status: 400 });
    }

    const result = await db
      .update(employees)
      .set({
        name,
        jobTitle: jobTitle || null,
        phone: phone || null,
        workCycle: normalizeWorkCycle(body.workCycle, cycleType),
        cycleType,
      })
      .where(eq(employees.id, employeeId))
      .returning();

    if (result.length === 0) {
      return NextResponse.json({ error: "Employee not found" }, { status: 404 });
    }

    return NextResponse.json(result[0]);
  } catch (error) {
    console.error("Employees PUT error:", error);
    return NextResponse.json({ error: "Failed to update employee" }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const employeeId = Number(id);

    if (!Number.isInteger(employeeId) || employeeId <= 0) {
      return NextResponse.json({ error: "Invalid employee id" }, { status: 400 });
    }

    await db.delete(attendance).where(eq(attendance.employeeId, employeeId));
    await db.delete(vacations).where(eq(vacations.employeeId, employeeId));

    const deleted = await db.delete(employees).where(eq(employees.id, employeeId)).returning();

    if (deleted.length === 0) {
      return NextResponse.json({ error: "Employee not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Employees DELETE error:", error);
    return NextResponse.json({ error: "Failed to delete employee" }, { status: 500 });
  }
}
