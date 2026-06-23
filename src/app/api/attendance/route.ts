import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { attendance, employees } from "@/db/schema";
import { and, asc, eq, gte, lte } from "drizzle-orm";

export const dynamic = "force-dynamic";

function isIsoDate(value: unknown): value is string {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");

    if (!isIsoDate(startDate) || !isIsoDate(endDate)) {
      return NextResponse.json({ error: "startDate and endDate required" }, { status: 400 });
    }

    const data = await db
      .select({
        id: attendance.id,
        employeeId: attendance.employeeId,
        employeeName: employees.name,
        jobTitle: employees.jobTitle,
        date: attendance.date,
        status: attendance.status,
        notes: attendance.notes,
      })
      .from(attendance)
      .leftJoin(employees, eq(attendance.employeeId, employees.id))
      .where(and(gte(attendance.date, startDate), lte(attendance.date, endDate)))
      .orderBy(asc(attendance.date), asc(attendance.employeeId));

    return NextResponse.json(data);
  } catch (error) {
    console.error("Attendance GET error:", error);
    return NextResponse.json({ error: "Failed to fetch attendance" }, { status: 500 });
  }
}
