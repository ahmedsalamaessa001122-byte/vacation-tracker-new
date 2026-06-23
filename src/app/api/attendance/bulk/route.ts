import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { attendance } from "@/db/schema";

export const dynamic = "force-dynamic";
import { and, eq, sql } from "drizzle-orm";

const VALID_STATUSES = new Set([
  "حاضر",
  "سهر",
  "عارضة حضور",
  "عارضة إجازة",
  "إجازة عارضة",
  "إجازة مرضية",
  "غياب",
  "بدون مرتب",
  "إجازة اعتيادية",
  "بدل سهرة",
]);

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const records = Array.isArray(body.records)
      ? (body.records as Array<{ employeeId: string | number; date: string; status: string }>)
      : null;

    if (!records) {
      return NextResponse.json({ error: "Invalid records" }, { status: 400 });
    }

    const recordsToDelete: Array<{ employeeId: number; date: string }> = [];
    const recordsToUpsert: Array<{ employeeId: number; date: string; status: string }> = [];

    for (const record of records) {
      const employeeId = Number(record.employeeId);
      const date = typeof record.date === "string" ? record.date : "";
      const status = typeof record.status === "string" ? record.status : "";

      if (!Number.isInteger(employeeId) || employeeId <= 0 || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        return NextResponse.json({ error: "Invalid attendance row" }, { status: 400 });
      }

      if (!status) {
        recordsToDelete.push({ employeeId, date });
        continue;
      }

      if (!VALID_STATUSES.has(status)) {
        return NextResponse.json({ error: `Invalid attendance status: ${status}` }, { status: 400 });
      }

      recordsToUpsert.push({ employeeId, date, status });
    }

    if (recordsToDelete.length > 0) {
      await Promise.all(
        recordsToDelete.map((record) =>
          db
            .delete(attendance)
            .where(and(eq(attendance.employeeId, record.employeeId), eq(attendance.date, record.date))),
        ),
      );
    }

    if (recordsToUpsert.length > 0) {
      await db
        .insert(attendance)
        .values(recordsToUpsert)
        .onConflictDoUpdate({
          target: [attendance.employeeId, attendance.date],
          set: {
            status: sql`excluded.status`,
          },
        });
    }

    return NextResponse.json({ success: true, saved: recordsToUpsert.length, deleted: recordsToDelete.length });
  } catch (error) {
    console.error("Attendance bulk save error:", error);
    return NextResponse.json({ error: "Failed to save attendance" }, { status: 500 });
  }
}
