import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { attendance, employees, vacations } from "@/db/schema";
import { sql } from "drizzle-orm";

export const dynamic = "force-dynamic";

const SETTINGS_PASSWORD = process.env.SETTINGS_PASSWORD || process.env.ADMIN_PASSWORD || "1234";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const password = typeof body.password === "string" ? body.password : "";

    if (password !== SETTINGS_PASSWORD) {
      return NextResponse.json({ error: "كلمة المرور غير صحيحة" }, { status: 401 });
    }

    const [employeeRows, attendanceRows, vacationRows, dbPing, duplicateRows, badAttendanceRows] = await Promise.all([
      db.select().from(employees),
      db.select().from(attendance),
      db.select().from(vacations),
      db.execute(sql`select 1 as ok`),
      db.execute(sql`
        select employee_id, date, count(*)::int as count
        from attendance
        group by employee_id, date
        having count(*) > 1
      `),
      db.execute(sql`
        select status, count(*)::int as count
        from attendance
        where status not in (
          'حاضر', 'سهر', 'عارضة حضور', 'عارضة إجازة', 'إجازة عارضة',
          'إجازة مرضية', 'غياب', 'بدون مرتب', 'إجازة اعتيادية', 'بدل سهرة'
        )
        group by status
      `),
    ]);

    const attendanceByStatus = attendanceRows.reduce<Record<string, number>>((acc, row) => {
      acc[row.status] = (acc[row.status] || 0) + 1;
      return acc;
    }, {});

    return NextResponse.json({
      ok: true,
      checkedAt: new Date().toISOString(),
      database: {
        connected: Array.isArray(dbPing.rows) ? dbPing.rows.length > 0 : true,
      },
      counts: {
        employees: employeeRows.length,
        attendance: attendanceRows.length,
        vacations: vacationRows.length,
      },
      attendanceByStatus,
      duplicates: duplicateRows.rows ?? [],
      invalidStatuses: badAttendanceRows.rows ?? [],
      recommendations: [
        "لو الموظفين لا يظهرون: افتح الإعدادات واضغط تحديث، ثم تأكد أن /api/employees يرجع 200.",
        "لو التراكر فشل: تأكد من اتصال قاعدة البيانات وعدم وجود حالات حضور غير معروفة.",
        "لو الحفظ لا يتم: تأكد أن كل صف له موظف وتاريخ وحالة صحيحة.",
        "لو البيانات قديمة: استخدم زر تحديث في أعلى الصفحة لأن كل APIs الحساسة تعمل بدون كاش.",
      ],
    });
  } catch (error) {
    console.error("Admin diagnostics error:", error);
    return NextResponse.json({ error: "فشل في تشغيل التشخيص" }, { status: 500 });
  }
}
