import { NextResponse } from "next/server";
import { db } from "@/db";
import { attendance, employees, vacations } from "@/db/schema";

export const dynamic = "force-dynamic";

function getVacationDaysForCycle(workDays: number): number {
  if (workDays >= 25) return 5;
  if (workDays >= 18) return 4;
  if (workDays >= 12) return 3;
  return 0;
}

const TIERS = [
  { width: 6, rate: 4.5, label: "المرحلة 2 (من 13-18 يوم • كل 4.5 أيام = 1 إجازة)" },
  { width: 7, rate: 5, label: "المرحلة 3 (من 19-25 يوم • كل 5 أيام = 1 إجازة)" },
  { width: Number.POSITIVE_INFINITY, rate: 5, label: "المرحلة 4 (من 26 فأكثر • كل 5 أيام = 1 إجازة)" },
] as const;

function computeGraduatedVacation(totalPresent: number) {
  if (totalPresent < 12) {
    return {
      earnedVacation: 0,
      currentTierIdx: 0,
      currentTierLabel: "المرحلة 1 (أول 12 يوم • 3 أيام إجازة)",
      daysInCurrentTier: totalPresent,
      daysNeededInTier: 12,
      daysToNextVacation: 12 - totalPresent,
      currentRate: 12,
    };
  }

  let earned = 3;
  let remainingDays = totalPresent - 12;
  let currentTierIdx = 0;
  let daysInCurrentTier = 0;
  let daysNeededInTier: number = TIERS[0].rate;
  let currentRate: number = TIERS[0].rate;
  let currentTierLabel: string = TIERS[0].label;

  for (let i = 0; i < TIERS.length; i++) {
    const tier = TIERS[i];
    const isLastTier = i === TIERS.length - 1;

    if (remainingDays < tier.width || isLastTier) {
      currentTierIdx = i + 1;
      daysNeededInTier = tier.rate;
      currentRate = tier.rate;
      currentTierLabel = tier.label;

      const fullVacationsInTier = Math.floor(remainingDays / tier.rate);
      earned += fullVacationsInTier;
      daysInCurrentTier = Number((remainingDays - fullVacationsInTier * tier.rate).toFixed(2));
      break;
    }

    earned += Math.floor(tier.width / tier.rate);
    remainingDays -= tier.width;
  }

  return {
    earnedVacation: earned,
    currentTierIdx,
    currentTierLabel,
    daysInCurrentTier,
    daysNeededInTier,
    daysToNextVacation: Number((Math.max(0, daysNeededInTier - daysInCurrentTier)).toFixed(2)),
    currentRate,
  };
}

function computeVariableVacation(totalPresent: number) {
  const stages = [
    { workDays: 12, vacationDays: 3, label: "مرحلة 1 (12 يوم)" },
    { workDays: 18, vacationDays: 4, label: "مرحلة 2 (18 يوم)" },
    { workDays: 25, vacationDays: 5, label: "مرحلة 3 (25 يوم)" },
  ] as const;

  const superCycleTotal = stages.reduce((sum, stage) => sum + stage.workDays, 0);
  const superCycleVac = stages.reduce((sum, stage) => sum + stage.vacationDays, 0);
  const completedSuper = Math.floor(totalPresent / superCycleTotal);
  const position = totalPresent % superCycleTotal;

  let currentStage = 0;
  let cumulative = 0;

  for (let i = 0; i < stages.length; i++) {
    if (position < cumulative + stages[i].workDays) {
      currentStage = i;
      break;
    }
    cumulative += stages[i].workDays;
    if (i === stages.length - 1) currentStage = i;
  }

  const stage = stages[currentStage];
  const daysInto = position - cumulative;
  const isStageComplete = daysInto >= stage.workDays;

  let earned = completedSuper * superCycleVac;
  for (let i = 0; i < currentStage; i++) earned += stages[i].vacationDays;
  if (isStageComplete) earned += stage.vacationDays;

  return {
    currentStage,
    currentStageLabel: stage.label,
    workCycle: stage.workDays,
    vacDaysPerCycle: stage.vacationDays,
    completedStages: completedSuper * stages.length + currentStage + (isStageComplete ? 1 : 0),
    completedSuperCycles: completedSuper,
    earnedVacationDays: earned,
    currentCycleDays: daysInto,
    daysToNextVacation: isStageComplete ? 0 : stage.workDays - daysInto,
    isStageComplete,
    superCyclePosition: position,
    progressPct: stage.workDays > 0 ? Math.min((daysInto / stage.workDays) * 100, 100) : 0,
  };
}

type AttendanceRow = typeof attendance.$inferSelect;
type VacationRow = typeof vacations.$inferSelect;
type EmployeeRow = typeof employees.$inferSelect;

export async function GET() {
  try {
    const [employeeRows, attendanceRows, vacationRows] = await Promise.all([
      db.select().from(employees).orderBy(employees.id),
      db.select().from(attendance),
      db.select().from(vacations),
    ]);

    const attendanceByEmployee = new Map<number, AttendanceRow[]>();
    for (const row of attendanceRows) {
      const list = attendanceByEmployee.get(row.employeeId) ?? [];
      list.push(row);
      attendanceByEmployee.set(row.employeeId, list);
    }

    const vacationsByEmployee = new Map<number, VacationRow[]>();
    for (const row of vacationRows) {
      const list = vacationsByEmployee.get(row.employeeId) ?? [];
      list.push(row);
      vacationsByEmployee.set(row.employeeId, list);
    }

    const trackerData = employeeRows.map((emp: EmployeeRow) => {
      const allAttendance = attendanceByEmployee.get(emp.id) ?? [];
      const employeeVacations = vacationsByEmployee.get(emp.id) ?? [];

      const presentRecords = allAttendance.filter((row) => row.status === "حاضر");
      const saharRecords = allAttendance.filter((row) => row.status === "سهر");
      const casualPresentRecords = allAttendance.filter((row) => row.status === "عارضة حضور");
      const casualVacationRecords = allAttendance.filter(
        (row) => row.status === "عارضة إجازة" || row.status === "إجازة عارضة",
      );
      const sickLeaveRecords = allAttendance.filter((row) => row.status === "إجازة مرضية");
      const absentRecords = allAttendance.filter((row) => row.status === "غياب");
      const unpaidLeaveRecords = allAttendance.filter((row) => row.status === "بدون مرتب");
      const overtimeLeaveRecords = allAttendance.filter((row) => row.status === "بدل سهرة");
      const regularVacationRecords = allAttendance.filter((row) => row.status === "إجازة اعتيادية");

      const casualPresentCredit = casualPresentRecords.length;
      const casualVacationDebit = casualVacationRecords.length;
      const officialLeaveRecords = allAttendance.filter((row) => row.status === "إجازة رسمية");
      const annualLeaveRecords = allAttendance.filter((row) => row.status === "إجازة سنوية");
      const absentPenalty = absentRecords.length * 2;
      const effectivePresent = Math.max(
        0,
        presentRecords.length + saharRecords.length + casualPresentCredit - absentPenalty,
      );
      const saharBalance = saharRecords.length - overtimeLeaveRecords.length;
      const vacationDaysTaken =
        employeeVacations.reduce((sum, row) => sum + (row.vacationDays || 0), 0) +
        regularVacationRecords.length +
        casualVacationDebit;

      const baseStats = {
        employeeId: emp.id,
        name: emp.name,
        jobTitle: emp.jobTitle,
        phone: emp.phone,
        totalPresent: effectivePresent,
        casualPresentDays: casualPresentRecords.length,
        casualVacationDays: casualVacationRecords.length,
        sickLeave: sickLeaveRecords.length,
        absent: absentRecords.length,
        unpaidLeave: unpaidLeaveRecords.length,
        nightOvertime: overtimeLeaveRecords.length,
        saharDays: saharRecords.length,
        saharBalance,
        casualPresentCredit,
        casualVacationDebit,
        absentPenalty,
        officialLeave: officialLeaveRecords.length,
        annualLeave: annualLeaveRecords.length,
        vacationDaysTaken,
      };

      if (emp.cycleType === "graduated") {
        const graduated = computeGraduatedVacation(effectivePresent);
        const vacationBalance = graduated.earnedVacation - vacationDaysTaken;
        const progressPct =
          graduated.daysNeededInTier > 0
            ? Math.min((graduated.daysInCurrentTier / graduated.daysNeededInTier) * 100, 100)
            : 0;

        return {
          ...baseStats,
          workCycle: graduated.currentRate,
          vacDaysPerCycle: graduated.currentTierIdx === 0 ? 3 : 1,
          cycleType: "graduated" as const,
          currentStage: graduated.currentTierIdx,
          currentStageLabel: graduated.currentTierLabel,
          completedStages: graduated.earnedVacation,
          completedSuperCycles: 0,
          completedCycles: graduated.earnedVacation,
          earnedVacationDays: graduated.earnedVacation,
          vacationBalance,
          currentCycleDays: graduated.currentTierIdx === 0 ? effectivePresent : graduated.daysInCurrentTier,
          daysToNextVacation: graduated.daysToNextVacation,
          isStageComplete:
            graduated.daysNeededInTier > 0 && graduated.daysInCurrentTier >= graduated.daysNeededInTier,
          superCyclePosition: effectivePresent,
          progressPct: graduated.currentTierIdx === 0 ? Math.min((effectivePresent / 12) * 100, 100) : progressPct,
        };
      }

      if (emp.cycleType === "variable") {
        const variable = computeVariableVacation(effectivePresent);
        return {
          ...baseStats,
          workCycle: variable.workCycle,
          vacDaysPerCycle: variable.vacDaysPerCycle,
          cycleType: "variable" as const,
          currentStage: variable.currentStage,
          currentStageLabel: variable.currentStageLabel,
          completedStages: variable.completedStages,
          completedSuperCycles: variable.completedSuperCycles,
          completedCycles: variable.completedStages,
          earnedVacationDays: variable.earnedVacationDays,
          vacationBalance: variable.earnedVacationDays - vacationDaysTaken,
          currentCycleDays: variable.currentCycleDays,
          daysToNextVacation: variable.daysToNextVacation,
          isStageComplete: variable.isStageComplete,
          superCyclePosition: variable.superCyclePosition,
          progressPct: variable.progressPct,
        };
      }

      const workCycle = emp.workCycle || 12;
      const vacDaysPerCycle = getVacationDaysForCycle(workCycle);
      const completedCycles = workCycle > 0 ? Math.floor(effectivePresent / workCycle) : 0;
      const earnedVacationDays = completedCycles * vacDaysPerCycle;
      const currentCycleDays = workCycle > 0 ? effectivePresent % workCycle : 0;

      return {
        ...baseStats,
        workCycle,
        vacDaysPerCycle,
        cycleType: "fixed" as const,
        currentStage: 0,
        currentStageLabel: null,
        completedStages: completedCycles,
        completedSuperCycles: 0,
        completedCycles,
        earnedVacationDays,
        vacationBalance: earnedVacationDays - vacationDaysTaken,
        currentCycleDays,
        daysToNextVacation: workCycle > 0 ? workCycle - currentCycleDays : 0,
        isStageComplete: false,
        superCyclePosition: 0,
        progressPct: workCycle > 0 ? Math.min((currentCycleDays / workCycle) * 100, 100) : 0,
      };
    });

    return NextResponse.json(trackerData);
  } catch (error) {
    console.error("Tracker error:", error);
    return NextResponse.json({ error: "Failed to fetch tracker data" }, { status: 500 });
  }
}
