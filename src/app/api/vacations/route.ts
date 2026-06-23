import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { employees, vacations } from "@/db/schema";
import { desc, eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

function getVacationDays(workDays: number): number {
  if (workDays >= 25) return 5;
  if (workDays >= 18) return 4;
  if (workDays >= 12) return 3;
  return 0;
}

function isIsoDate(value: unknown): value is string {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

export async function GET() {
  try {
    const data = await db
      .select({
        id: vacations.id,
        employeeId: vacations.employeeId,
        employeeName: employees.name,
        jobTitle: employees.jobTitle,
        workDays: vacations.workDays,
        vacationDays: vacations.vacationDays,
        startDate: vacations.startDate,
        endDate: vacations.endDate,
        vacationStartDate: vacations.vacationStartDate,
        vacationEndDate: vacations.vacationEndDate,
        status: vacations.status,
        notes: vacations.notes,
        createdAt: vacations.createdAt,
      })
      .from(vacations)
      .leftJoin(employees, eq(vacations.employeeId, employees.id))
      .orderBy(desc(vacations.createdAt));

    return NextResponse.json(data);
  } catch (error) {
    console.error("Vacations GET error:", error);
    return NextResponse.json({ error: "Failed to fetch vacations" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const employeeId = Number(body.employeeId);
    const workDays = Number(body.workDays);
    const manualVacationDays = Number(body.vacationDays);
    const startDate = body.startDate;
    const endDate = body.endDate;
    const vacationStartDate = body.vacationStartDate;
    const vacationEndDate = body.vacationEndDate;
    const notes = typeof body.notes === "string" ? body.notes.trim() : "";

    if (!Number.isInteger(employeeId) || employeeId <= 0) {
      return NextResponse.json({ error: "Invalid employee" }, { status: 400 });
    }

    if (!Number.isInteger(workDays) || workDays <= 0 || workDays > 365) {
      return NextResponse.json({ error: "Invalid work days" }, { status: 400 });
    }

    const vacationDays = Number.isInteger(manualVacationDays) && manualVacationDays > 0 && manualVacationDays <= 60
      ? manualVacationDays
      : getVacationDays(workDays);

    if (vacationDays <= 0) {
      return NextResponse.json({ error: "Invalid vacation days" }, { status: 400 });
    }

    if (!isIsoDate(startDate) || !isIsoDate(endDate)) {
      return NextResponse.json({ error: "Invalid work dates" }, { status: 400 });
    }

    if (startDate > endDate) {
      return NextResponse.json({ error: "Start date must be before end date" }, { status: 400 });
    }

    if (vacationStartDate && !isIsoDate(vacationStartDate)) {
      return NextResponse.json({ error: "Invalid vacation start date" }, { status: 400 });
    }

    if (vacationEndDate && !isIsoDate(vacationEndDate)) {
      return NextResponse.json({ error: "Invalid vacation end date" }, { status: 400 });
    }

    if (vacationStartDate && vacationEndDate && vacationStartDate > vacationEndDate) {
      return NextResponse.json({ error: "Vacation start date must be before vacation end date" }, { status: 400 });
    }

    const employee = await db.select().from(employees).where(eq(employees.id, employeeId)).limit(1);
    if (employee.length === 0) {
      return NextResponse.json({ error: "Employee not found" }, { status: 404 });
    }

    const result = await db
      .insert(vacations)
      .values({
        employeeId,
        workDays,
        vacationDays,
        startDate,
        endDate,
        vacationStartDate: vacationStartDate || null,
        vacationEndDate: vacationEndDate || null,
        notes: notes || null,
      })
      .returning();

    return NextResponse.json(result[0], { status: 201 });
  } catch (error) {
    console.error("Vacations POST error:", error);
    return NextResponse.json({ error: "Failed to create vacation" }, { status: 500 });
  }
}
