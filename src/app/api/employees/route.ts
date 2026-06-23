import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { employees } from "@/db/schema";
import { asc } from "drizzle-orm";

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

export async function GET() {
  try {
    const data = await db.select().from(employees).orderBy(asc(employees.id));
    return NextResponse.json(data);
  } catch (error) {
    console.error("Employees GET error:", error);
    return NextResponse.json({ error: "Failed to fetch employees" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const jobTitle = typeof body.jobTitle === "string" ? body.jobTitle.trim() : "";
    const phone = typeof body.phone === "string" ? body.phone.trim() : "";
    const cycleType = normalizeCycleType(body.cycleType);

    if (!name) {
      return NextResponse.json({ error: "Name is required" }, { status: 400 });
    }

    const result = await db
      .insert(employees)
      .values({
        name,
        jobTitle: jobTitle || null,
        phone: phone || null,
        workCycle: normalizeWorkCycle(body.workCycle, cycleType),
        cycleType,
      })
      .returning();

    return NextResponse.json(result[0], { status: 201 });
  } catch (error) {
    console.error("Employees POST error:", error);
    return NextResponse.json({ error: "Failed to create employee" }, { status: 500 });
  }
}
