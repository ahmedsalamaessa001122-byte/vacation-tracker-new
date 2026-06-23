import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { attendance, employees } from "@/db/schema";
import { and, eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

// Expected employee name order from the spreadsheet (column B to Y)
const SHEET_COLUMN_HEADERS = [
  "عمرو أمين",
  "احمد يعقوب",
  "احمد سلامة",
  "يوسف الشندويلى",
  "محمد ابو سعدة",
  "رمضان عصام",
  "عبدالرحمن ششتاوى",
  "محمد حسن",
  "محمد الشناوى",
  "حسين السيد",
  "اسماعيل جميل",
  "احمد مصطفى",
  "مصطفى نصار",
  "بسام محمد",
  "اسماعيل شحاتة",
  "محمد رضا",
  "احمد اسماعيل",
  "محمود رسلان",
  "مؤمن عبدة",
];

// Column groups (each group has 1 employee)
// Group 1: "الإجازة" - عمرو أمين (starts as graduated 12-day cycle)
// Group 2-6: "الحضور" - احمد يعقوب → محمد الشناوى
// Group 7: "غياب" - حسين السيد
// Group 8-10: "بدون مرتب" - اسماعيل جميل → بسام محمد
// Group 11-12: "العارضة" - اسماعيل شحاتة → محمد رضا
// Group 13: "عليه ايام" - احمد اسماعيل
// Group 14: "مرضي" - محمود رسلان
// Group 15: "خالص" - مؤمن عبدة (حضور فعلي)
// Group 16: "بدل اجازة" - مؤمن عبدة (بدل إجازة)

// Mapping column index (0-based) → employee name based on the screenshot
const COLUMN_TO_EMPLOYEE: Record<number, string> = {
  1: "عمرو أمين",
  2: "احمد يعقوب",
  3: "احمد سلامة",
  4: "يوسف الشندويلى",
  5: "محمد ابو سعدة",
  6: "رمضان عصام",
  7: "عبدالرحمن ششتاوى",
  8: "محمد حسن",
  9: "محمد الشناوى",
  10: "حسين السيد",
  11: "اسماعيل جميل",
  12: "احمد مصطفى",
  13: "مصطفى نصار",
  14: "بسام محمد",
  15: "اسماعيل شحاتة",
  16: "محمد رضا",
  17: "احمد اسماعيل",
  18: "محمود رسلان",
  19: "مؤمن عبدة",
  24: "مؤمن عبدة", // بدل اجازة column (column Y = 25th, index 24)
};

const COLUMN_STATUS: Record<number, string> = {
  1: "حاضر",
  2: "حاضر",
  3: "حاضر",
  4: "حاضر",
  5: "حاضر",
  6: "حاضر",
  7: "حاضر",
  8: "حاضر",
  9: "حPresent",
  10: "حاضر",
  11: "حاضر",
  12: "بدون مرتب",
  13: "بدون مرتب",
  14: "بدون مرتب",
  15: "عارضة حضور",
  16: "عارضة حضور",
  17: "حاضر",
  18: "إجازة مرضية",
  19: "حاضر",
  24: "بدل سهرة",
};

function parseExcelDate(serial: number): string | null {
  // Excel serial date: days since 1900-01-01 (with 1900 leap year bug)
  if (!serial || serial < 1) return null;
  const excelEpoch = new Date(1899, 11, 30);
  const date = new Date(excelEpoch.getTime() + serial * 86400000);
  if (isNaN(date.getTime())) return null;
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function parseSpreadsheetDate(text: string): string | null {
  // Format: "2-Jun-2026" or "25-May-2026"
  const match = text.trim().match(/^(\d{1,2})-(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)-(\d{4})$/i);
  if (!match) return null;
  const months: Record<string, string> = {
    jan: "01", feb: "02", mar: "03", apr: "04", may: "05", jun: "06",
    jul: "07", aug: "08", sep: "09", oct: "10", nov: "11", dec: "12",
  };
  return `${match[3]}-${months[match[2].toLowerCase()]}-${match[1].padStart(2, "0")}`;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { rows, mode } = body;

    if (!Array.isArray(rows)) {
      return NextResponse.json({ error: "Invalid rows format" }, { status: 400 });
    }

    // Build employee name → id map
    const employeeRows = await db.select().from(employees);
    const employeeIdByName = new Map<string, number>();
    for (const emp of employeeRows) {
      employeeIdByName.set(emp.name, emp.id);
    }

    const saved: Array<{ employeeId: number; date: string; status: string }> = [];
    const skipped: string[] = [];
    const errors: string[] = [];

    for (let rowIndex = 0; rowIndex < rows.length; rowIndex++) {
      const row = rows[rowIndex];
      if (!Array.isArray(row) || row.length < 2) continue;

      // Column A (index 0) is "اليوم" (day name), Column B (index 1) is "التاريخ"
      const dateCell = row[1];
      let date: string | null = null;

      if (typeof dateCell === "number") {
        date = parseExcelDate(dateCell);
      } else if (typeof dateCell === "string") {
        date = parseSpreadsheetDate(dateCell);
      }

      if (!date) {
        if (rowIndex < 5) continue; // header rows
        skipped.push(`Row ${rowIndex + 1}: invalid date "${String(dateCell)}"`);
        continue;
      }

      // For each employee column, detect status change
      for (let colIndex = 1; colIndex < Math.min(row.length, 26); colIndex++) {
        if (!(colIndex in COLUMN_TO_EMPLOYEE)) continue;

        const employeeName = COLUMN_TO_EMPLOYEE[colIndex];
        const defaultStatus = COLUMN_STATUS[colIndex] || "حاضر";
        const cellValue = row[colIndex];

        let status: string | null = null;

        if (typeof cellValue === "number" && cellValue > 0) {
          // Cumulative counter: presence is tracked, but for this import
          // we treat every non-empty cell as the default status for that column
          status = defaultStatus;
        } else if (typeof cellValue === "string" && cellValue.trim()) {
          // Special text entries like "مأمورية"
          const trimmed = cellValue.trim();
          if (/مأمور/i.test(trimmed)) {
            status = "إجازة اعتيادية";
          } else {
            const num = parseFloat(trimmed);
            if (!isNaN(num) && num > 0) status = defaultStatus;
          }
        }

        if (!status) continue;

        const employeeId = employeeIdByName.get(employeeName);
        if (!employeeId) {
          errors.push(`Employee "${employeeName}" not found`);
          continue;
        }

        saved.push({ employeeId, date, status });
      }
    }

    // Bulk upsert
    if (saved.length > 0) {
      await db
        .insert(attendance)
        .values(saved)
        .onConflictDoUpdate({
          target: [attendance.employeeId, attendance.date],
          set: { status: "excluded.status" },
        });
    }

    return NextResponse.json({
      saved: saved.length,
      skipped: skipped.length,
      errors: errors.length,
      errorMessages: errors,
    });
  } catch (error) {
    console.error("Attendance import error:", error);
    return NextResponse.json({ error: "فشل استيراد الحضور" }, { status: 500 });
  }
}
