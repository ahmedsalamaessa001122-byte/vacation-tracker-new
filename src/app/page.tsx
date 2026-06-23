"use client";

import { useState, useEffect, useCallback } from "react";

interface Employee {
  id: number;
  name: string;
  jobTitle: string | null;
  phone: string | null;
  workCycle: number;
  cycleType: string;
  active: boolean;
}

interface Vacation {
  id: number;
  employeeId: number;
  employeeName: string;
  jobTitle: string | null;
  workDays: number;
  vacationDays: number;
  startDate: string;
  endDate: string;
  vacationStartDate: string | null;
  vacationEndDate: string | null;
  status: string;
  notes: string | null;
  createdAt: string;
}

interface AttendanceRecord {
  id: number;
  employeeId: number;
  employeeName: string;
  jobTitle: string | null;
  date: string;
  status: string;
  notes: string | null;
}

interface TrackerData {
  employeeId: number;
  name: string;
  jobTitle: string | null;
  phone: string | null;
  workCycle: number;
  vacDaysPerCycle: number;
  cycleType: "fixed" | "variable" | "graduated";
  currentStage: number;
  currentStageLabel: string | null;
  completedStages: number;
  completedSuperCycles: number;
  totalPresent: number;
  completedCycles: number;
  earnedVacationDays: number;
  vacationDaysTaken: number;
  vacationBalance: number;
  currentCycleDays: number;
  daysToNextVacation: number;
  isStageComplete: boolean;
  superCyclePosition: number;
  progressPct: number;
  casualPresentDays: number;
  casualVacationDays: number;
  sickLeave: number;
  absent: number;
  unpaidLeave: number;
  nightOvertime: number;
  saharDays: number;
  saharBalance: number;
  casualPresentCredit: number;
  casualVacationDebit: number;
  absentPenalty: number;
  officialLeave: number;
  annualLeave: number;
}

type TabType = "tracker" | "attendance-sheet" | "vacations" | "employees" | "add-vacation" | "add-employee" | "reports" | "settings" | "install";

interface AdminDiagnostics {
  ok: boolean;
  checkedAt: string;
  database: { connected: boolean };
  counts: { employees: number; attendance: number; vacations: number };
  attendanceByStatus: Record<string, number>;
  duplicates: unknown[];
  invalidStatuses: Array<{ status: string; count: number }>;
  recommendations: string[];
}

const ATTENDANCE_TYPES = [
  { value: "حاضر", label: "حاضر", emoji: "✅", color: "bg-green-100 text-green-800 border-green-300" },
  { value: "سهر", label: "سهر", emoji: "🌃", color: "bg-violet-100 text-violet-800 border-violet-300" },
  { value: "عارضة حضور", label: "عارضة حضور", emoji: "🟡", color: "bg-lime-100 text-lime-800 border-lime-300" },
  { value: "عارضة إجازة", label: "عارضة إجازة", emoji: "🏖️", color: "bg-yellow-100 text-yellow-800 border-yellow-300" },
  { value: "إجازة مرضية", label: "مرضي", emoji: "🤒", color: "bg-red-100 text-red-800 border-red-300" },
  { value: "غياب", label: "غياب", emoji: "❌", color: "bg-gray-200 text-gray-800 border-gray-400" },
  { value: "بدون مرتب", label: "بدون مرتب", emoji: "💰", color: "bg-orange-100 text-orange-800 border-orange-300" },
  { value: "إجازة اعتيادية", label: "اعتيادية", emoji: "🏠", color: "bg-blue-100 text-blue-800 border-blue-300" },
  { value: "بدل سهرة", label: "بدل سهرة", emoji: "🌙", color: "bg-indigo-100 text-indigo-800 border-indigo-300" },
  { value: "إجازة رسمية", label: "رسمية", emoji: "🏛️", color: "bg-cyan-100 text-cyan-800 border-cyan-300" },
  { value: "إجازة سنوية", label: "سنوية", emoji: "🎉", color: "bg-pink-100 text-pink-800 border-pink-300" },
];

export default function HomePage() {
  const [activeTab, setActiveTab] = useState<TabType>("tracker");
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [vacations, setVacations] = useState<Vacation[]>([]);
  const [trackerData, setTrackerData] = useState<TrackerData[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<{ text: string; type: "success" | "error" } | null>(null);

  // Attendance sheet state
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  });
  const [attendanceData, setAttendanceData] = useState<Record<string, string>>({});
  const [savingAttendance, setSavingAttendance] = useState(false);

  // Employee form
  const [empName, setEmpName] = useState("");
  const [empJobTitle, setEmpJobTitle] = useState("مساح");
  const [empPhone, setEmpPhone] = useState("");
  const [empWorkCycle, setEmpWorkCycle] = useState("12");
  const [empCycleType, setEmpCycleType] = useState<"fixed" | "variable" | "graduated">("fixed");
  const [editingEmpId, setEditingEmpId] = useState<number | null>(null);

  // Vacation form
  const [vacEmployeeId, setVacEmployeeId] = useState("");
  const [vacWorkDays, setVacWorkDays] = useState<string>("12");
  const [vacCustomWorkDays, setVacCustomWorkDays] = useState("30");
  const [vacCustomVacationDays, setVacCustomVacationDays] = useState("6");
  const [vacStartDate, setVacStartDate] = useState("");
  const [vacEndDate, setVacEndDate] = useState("");
  const [vacVacStartDate, setVacVacStartDate] = useState("");
  const [vacVacEndDate, setVacVacEndDate] = useState("");
  const [vacNotes, setVacNotes] = useState("");

  // Edit vacation
  const [editingVacId, setEditingVacId] = useState<number | null>(null);
  const [editVacStatus, setEditVacStatus] = useState("");

  // بدل سهرة modal
  const [showOvertimeModal, setShowOvertimeModal] = useState(false);
  const [overtimeEmpId, setOvertimeEmpId] = useState("");
  const [overtimeDate, setOvertimeDate] = useState("");
  const [overtimeType, setOvertimeType] = useState<"present" | "vacation">("present");
  const [overtimeVacType, setOvertimeVacType] = useState("إجازة اعتيادية");
  const [savingOvertime, setSavingOvertime] = useState(false);

  // Settings state
  const [settingsPassword, setSettingsPassword] = useState("");
  const [settingsUnlocked, setSettingsUnlocked] = useState(false);
  const [settingsLoading, setSettingsLoading] = useState(false);
  const [diagnostics, setDiagnostics] = useState<AdminDiagnostics | null>(null);

  // Import state
  const [importProgress, setImportProgress] = useState<{ saved: number; skipped: number; errors: number } | null>(null);
  const [importLoading, setImportLoading] = useState(false);

  async function fetchJsonWithRetry<T>(url: string, options: RequestInit = {}, retries = 1): Promise<T> {
    let lastError: Error | null = null;
    for (let attempt = 0; attempt <= retries; attempt++) {
      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 15000);
      try {
        const res = await fetch(url, { ...options, cache: "no-store", signal: controller.signal });
        const data = await res.json().catch(() => null);
        if (!res.ok) throw new Error((data && typeof data.error === "string" ? data.error : "Request failed"));
        return data as T;
      } catch (error) {
        lastError = error instanceof Error ? error : new Error("Request failed");
        if (attempt < retries) await new Promise((resolve) => window.setTimeout(resolve, 500));
      } finally {
        window.clearTimeout(timeoutId);
      }
    }
    throw lastError ?? new Error("Request failed");
  }

  const fetchEmployees = useCallback(async () => {
    try {
      const data = await fetchJsonWithRetry<Employee[]>("/api/employees");
      if (!Array.isArray(data)) throw new Error("Invalid employees response");
      setEmployees(data);
    } catch (error) {
      console.error("Fetch employees failed:", error);
      showMessage("فشل في جلب بيانات الموظفين", "error");
    }
  }, []);

  const importEmployeesOrder = [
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

  const fetchVacations = useCallback(async () => {
    try {
      const data = await fetchJsonWithRetry<Vacation[]>("/api/vacations");
      if (!Array.isArray(data)) throw new Error("Invalid vacations response");
      setVacations(data);
    } catch (error) {
      console.error("Fetch vacations failed:", error);
      showMessage("فشل في جلب بيانات الإجازات", "error");
    }
  }, []);

  const fetchTracker = useCallback(async () => {
    try {
      const data = await fetchJsonWithRetry<TrackerData[]>("/api/tracker");
      if (!Array.isArray(data)) throw new Error("Invalid tracker response");
      setTrackerData(data);
    } catch (error) {
      console.error("Fetch tracker failed:", error);
      showMessage("فشل في جلب بيانات التراكر - تم منع التهنيج وحاول مرة أخرى", "error");
    }
  }, []);

  const fetchAttendance = useCallback(async (month: string) => {
    try {
      const [year, monthNum] = month.split("-");
      const startDate = `${year}-${monthNum}-01`;
      const lastDay = new Date(parseInt(year), parseInt(monthNum), 0).getDate();
      const endDate = `${year}-${monthNum}-${String(lastDay).padStart(2, "0")}`;
      const data = await fetchJsonWithRetry<AttendanceRecord[]>(`/api/attendance?startDate=${startDate}&endDate=${endDate}`);
      if (!Array.isArray(data)) throw new Error("Invalid attendance response");
      const dataMap: Record<string, string> = {};
      data.forEach((record: AttendanceRecord) => {
        dataMap[`${record.employeeId}-${record.date}`] = normalizeAttendanceStatus(record.status);
      });
      setAttendanceData(dataMap);
    } catch (error) {
      console.error("Fetch attendance failed:", error);
      showMessage("فشل في جلب بيانات الحضور", "error");
    }
  }, []);

  useEffect(() => {
    Promise.all([fetchEmployees(), fetchVacations(), fetchTracker()]).finally(() =>
      setLoading(false)
    );
  }, [fetchEmployees, fetchVacations, fetchTracker]);

  useEffect(() => {
    if (selectedMonth) {
      fetchAttendance(selectedMonth);
    }
  }, [selectedMonth, fetchAttendance]);

  // Service worker registration for PWA
  useEffect(() => {
    if (typeof window !== "undefined" && "serviceWorker" in navigator) {
      window.addEventListener("load", () => {
        navigator.serviceWorker.register("/sw.js").catch(() => {
          // Service worker registration failed - not critical
        });
      });
    }
  }, []);

  // Auto-sync: refresh when user comes back or focuses the window
  useEffect(() => {
    function syncOnFocus() {
      Promise.allSettled([fetchEmployees(), fetchVacations(), fetchTracker(), fetchAttendance(selectedMonth)]);
    }

    window.addEventListener("focus", syncOnFocus);
    window.addEventListener("online", syncOnFocus);
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") syncOnFocus();
    });

    const interval = window.setInterval(syncOnFocus, 60000); // every 60 seconds

    return () => {
      window.removeEventListener("focus", syncOnFocus);
      window.removeEventListener("online", syncOnFocus);
      window.clearInterval(interval);
    };
  }, [fetchEmployees, fetchVacations, fetchTracker, fetchAttendance, selectedMonth]);

  function showMessage(text: string, type: "success" | "error") {
    setMessage({ text, type });
    setTimeout(() => setMessage(null), 4000);
  }

  const trackerTroubleshootingRows = [
    ["السبب", "الأعراض", "طريقة الحل"],
    ["انقطاع أو بطء قاعدة البيانات", "فشل جلب الموظفين أو التراكر", "افتح الإعدادات وشغّل التشخيص، ثم اضغط زر تحديث"],
    ["حالة حضور غير معروفة", "التراكر يفشل عند الحساب", "استخدم الحالات الموجودة فقط أو صحح الحالة من شيت الحضور"],
    ["تكرار نفس الموظف في نفس اليوم", "الحفظ بطيء أو الحساب غير ثابت", "تم إضافة قيد يمنع التكرار، واختيار - يحذف السجل"],
    ["الكاش أو بيانات قديمة", "الواجهة تعرض أرقام قديمة", "كل APIs الحساسة بدون كاش، واستخدم زر تحديث في الهيدر"],
    ["إدخال إجازة نظامية غير صحيح", "فشل حفظ الإجازة", "تأكد من الموظف والتواريخ وأيام العمل وأيام الإجازة اليدوية"],
    ["رصيد بدل السهرة بالسالب", "الموظف استخدم بدل سهرة أكثر من السهر المسجل", "سجل أيام السهر أولًا أو عدّل أيام بدل السهرة"],
  ];

  function downloadTroubleshootingCsv() {
    const csv = trackerTroubleshootingRows
      .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "tracker-troubleshooting.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  async function runDiagnostics(e?: React.FormEvent) {
    e?.preventDefault();
    if (!settingsPassword) {
      showMessage("اكتب كلمة مرور الإعدادات", "error");
      return;
    }
    setSettingsLoading(true);
    try {
      const res = await fetch("/api/admin/diagnostics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: settingsPassword }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(typeof data?.error === "string" ? data.error : "فشل فتح الإعدادات");
      }
      setDiagnostics(data as AdminDiagnostics);
      setSettingsUnlocked(true);
      showMessage("تم فتح الإعدادات وتشغيل التشخيص ✅", "success");
    } catch (error) {
      showMessage(error instanceof Error ? error.message : "فشل فتح الإعدادات", "error");
    } finally {
      setSettingsLoading(false);
    }
  }

  function getVacationDays(workDays: number): number {
    if (workDays >= 25) return 5;
    if (workDays >= 18) return 4;
    if (workDays >= 12) return 3;
    return 0;
  }

  function getDaysInMonth(month: string): number[] {
    const [year, monthNum] = month.split("-");
    const lastDay = new Date(parseInt(year), parseInt(monthNum), 0).getDate();
    return Array.from({ length: lastDay }, (_, i) => i + 1);
  }

  function formatDate(month: string, day: number): string {
    return `${month}-${String(day).padStart(2, "0")}`;
  }

  function getDayName(month: string, day: number): string {
    const date = new Date(`${month}-${String(day).padStart(2, "0")}`);
    const days = ["أحد", "إثنين", "ثلاثاء", "أربعاء", "خميس", "جمعة", "سبت"];
    return days[date.getDay()];
  }

  function isFriday(month: string, day: number): boolean {
    const date = new Date(`${month}-${String(day).padStart(2, "0")}`);
    return date.getDay() === 5;
  }

  function handleAttendanceChange(employeeId: number, date: string, status: string) {
    const key = `${employeeId}-${date}`;
    setAttendanceData((prev) => ({ ...prev, [key]: status }));
  }

  async function saveAttendance() {
    setSavingAttendance(true);
    try {
      const records = Object.entries(attendanceData).map(([key, status]) => {
        const dashIdx = key.indexOf("-");
        const employeeId = key.substring(0, dashIdx);
        const date = key.substring(dashIdx + 1);
        return { employeeId, date, status };
      });

      const res = await fetch("/api/attendance/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ records }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(typeof data?.error === "string" ? data.error : "فشل في حفظ البيانات");
      }
      showMessage("تم حفظ بيانات الحضور بنجاح ✅", "success");
      await Promise.all([fetchAttendance(selectedMonth), fetchTracker()]);
    } catch (error) {
      showMessage(error instanceof Error ? error.message : "فشل في حفظ البيانات", "error");
    } finally {
      setSavingAttendance(false);
    }
  }

  async function handleSaveEmployee(e: React.FormEvent) {
    e.preventDefault();
    if (!empName.trim()) {
      showMessage("اسم الموظف مطلوب", "error");
      return;
    }

    try {
      const payload = {
        name: empName,
        jobTitle: empJobTitle,
        phone: empPhone,
        workCycle: empWorkCycle,
        cycleType: empCycleType,
      };
      const res = await fetch(editingEmpId ? `/api/employees/${editingEmpId}` : "/api/employees", {
        method: editingEmpId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(typeof data?.error === "string" ? data.error : "فشل في حفظ بيانات الموظف");
      }

      showMessage(editingEmpId ? "تم تعديل بيانات الموظف بنجاح" : "تم إضافة الموظف بنجاح", "success");
      setEditingEmpId(null);
      setEmpName("");
      setEmpJobTitle("مساح");
      setEmpPhone("");
      setEmpWorkCycle("12");
      setEmpCycleType("fixed");
      await Promise.all([fetchEmployees(), fetchTracker()]);
      setActiveTab("employees");
    } catch (error) {
      showMessage(error instanceof Error ? error.message : "فشل في حفظ بيانات الموظف", "error");
    }
  }

  async function handleDeleteEmployee(id: number) {
    if (!confirm("هل أنت متأكد من حذف هذا الموظف؟")) return;
    try {
      const res = await fetch(`/api/employees/${id}`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(typeof data?.error === "string" ? data.error : "فشل في حذف الموظف");
      }
      showMessage("تم حذف الموظف بنجاح", "success");
      await Promise.all([fetchEmployees(), fetchVacations(), fetchTracker(), fetchAttendance(selectedMonth)]);
    } catch (error) {
      showMessage(error instanceof Error ? error.message : "فشل في حذف الموظف", "error");
    }
  }

  function startEditEmployee(emp: Employee) {
    setEditingEmpId(emp.id);
    setEmpName(emp.name);
    setEmpJobTitle(emp.jobTitle || "مساح");
    setEmpPhone(emp.phone || "");
    setEmpWorkCycle(String(emp.workCycle || 12));
    setEmpCycleType((emp.cycleType as "fixed" | "variable" | "graduated") || "fixed");
    setActiveTab("add-employee");
  }

  async function handleSaveVacation(e: React.FormEvent) {
    e.preventDefault();
    if (!vacEmployeeId || !vacWorkDays || !vacStartDate || !vacEndDate) {
      showMessage("جميع الحقول المطلوبة يجب ملؤها", "error");
      return;
    }
    try {
      const workDaysToSave = vacWorkDays === "custom" ? vacCustomWorkDays : vacWorkDays;
      const vacationDaysToSave = vacWorkDays === "custom" ? vacCustomVacationDays : String(getVacationDays(parseInt(vacWorkDays, 10)));

      const res = await fetch("/api/vacations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          employeeId: vacEmployeeId,
          workDays: workDaysToSave,
          vacationDays: vacationDaysToSave,
          startDate: vacStartDate,
          endDate: vacEndDate,
          vacationStartDate: vacVacStartDate || null,
          vacationEndDate: vacVacEndDate || null,
          notes: vacNotes,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(typeof data?.error === "string" ? data.error : "فشل في إضافة الإجازة");
      }
      showMessage("تم إضافة الإجازة بنجاح", "success");
      setVacEmployeeId("");
      setVacWorkDays("12");
      setVacCustomWorkDays("30");
      setVacCustomVacationDays("6");
      setVacStartDate("");
      setVacEndDate("");
      setVacVacStartDate("");
      setVacVacEndDate("");
      setVacNotes("");
      await Promise.all([fetchVacations(), fetchTracker()]);
      setActiveTab("vacations");
    } catch (err) {
      showMessage(err instanceof Error ? err.message : "فشل في إضافة الإجازة", "error");
    }
  }

  async function handleUpdateVacationStatus(id: number, status: string) {
    try {
      const res = await fetch(`/api/vacations/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(typeof data?.error === "string" ? data.error : "فشل في تحديث حالة الإجازة");
      }
      showMessage("تم تحديث حالة الإجازة", "success");
      setEditingVacId(null);
      await Promise.all([fetchVacations(), fetchTracker()]);
    } catch (error) {
      showMessage(error instanceof Error ? error.message : "فشل في تحديث حالة الإجازة", "error");
    }
  }

  async function handleDeleteVacation(id: number) {
    if (!confirm("هل أنت متأكد من حذف هذه الإجازة؟")) return;
    try {
      const res = await fetch(`/api/vacations/${id}`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(typeof data?.error === "string" ? data.error : "فشل في حذف الإجازة");
      }
      showMessage("تم حذف الإجازة بنجاح", "success");
      await Promise.all([fetchVacations(), fetchTracker()]);
    } catch (error) {
      showMessage(error instanceof Error ? error.message : "فشل في حذف الإجازة", "error");
    }
  }

  async function handleSaveOvertime(e: React.FormEvent) {
    e.preventDefault();
    if (!overtimeEmpId || !overtimeDate) {
      showMessage("اختر الموظف والتاريخ", "error");
      return;
    }
    setSavingOvertime(true);
    try {
      const status = overtimeType === "present" ? "سهر" : overtimeVacType;
      const res = await fetch("/api/attendance/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          records: [{ employeeId: overtimeEmpId, date: overtimeDate, status }],
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(typeof data?.error === "string" ? data.error : "فشل في تسجيل السهر/بدل السهرة");
      }
      const emp = employees.find((e) => e.id === parseInt(overtimeEmpId, 10));
      showMessage(
        overtimeType === "present"
          ? `🌃 تم تسجيل سهر لـ ${emp?.name} في ${overtimeDate} وتم إضافة يوم بدل سهرة له`
          : `🌙 تم تسجيل ${overtimeVacType} لـ ${emp?.name} في ${overtimeDate}`,
        "success"
      );
      setShowOvertimeModal(false);
      setOvertimeEmpId("");
      setOvertimeDate("");
      setOvertimeType("present");
      setOvertimeVacType("إجازة اعتيادية");
      await Promise.all([fetchTracker(), fetchAttendance(selectedMonth)]);
    } catch (error) {
      showMessage(error instanceof Error ? error.message : "فشل في تسجيل بدل السهرة", "error");
    } finally {
      setSavingOvertime(false);
    }
  }

  function getStatusColor(status: string) {
    switch (status) {
      case "مجدولة": return "bg-blue-100 text-blue-800";
      case "جارية": return "bg-green-100 text-green-800";
      case "منتهية": return "bg-gray-200 text-gray-700";
      default: return "bg-gray-100 text-gray-600";
    }
  }

  function getWorkDaysBadge(workDays: number) {
    if (workDays >= 25) return "bg-purple-100 text-purple-800 border-purple-300";
    if (workDays >= 18) return "bg-orange-100 text-orange-800 border-orange-300";
    return "bg-teal-100 text-teal-800 border-teal-300";
  }

  const VARIABLE_STAGES = [
    { workDays: 12, vacationDays: 3, label: "المرحلة 1", color: "from-teal-500 to-teal-600", bg: "bg-teal-50", text: "text-teal-700", border: "border-teal-200" },
    { workDays: 18, vacationDays: 4, label: "المرحلة 2", color: "from-orange-500 to-orange-600", bg: "bg-orange-50", text: "text-orange-700", border: "border-orange-200" },
    { workDays: 25, vacationDays: 5, label: "المرحلة 3", color: "from-purple-500 to-purple-600", bg: "bg-purple-50", text: "text-purple-700", border: "border-purple-200" },
  ];

  const GRADUATED_TIERS = [
    { stage: "🥉 المرحلة 1", days: "أول 12 يوم", rate: "3 أيام إجازة", emoji: "🥉", color: "bg-teal-100 text-teal-800 border-teal-300" },
    { stage: "🥈 المرحلة 2", days: "من 13-18 يوم", rate: "كل 4.5 أيام = 1 إجازة", emoji: "🥈", color: "bg-orange-100 text-orange-800 border-orange-300" },
    { stage: "🥇 المرحلة 3", days: "من 19-25 يوم", rate: "كل 5 أيام = 1 إجازة", emoji: "🥇", color: "bg-purple-100 text-purple-800 border-purple-300" },
    { stage: "🏆 المرحلة 4", days: "من 26 فأكثر", rate: "كل 5 أيام = 1 إجازة", emoji: "🏆", color: "bg-amber-100 text-amber-800 border-amber-300" },
  ];

  function normalizeAttendanceStatus(status: string) {
    if (status === "إجازة عارضة") return "عارضة إجازة";
    return status;
  }

  function getAttendanceType(status: string) {
    const normalizedStatus = normalizeAttendanceStatus(status);
    return ATTENDANCE_TYPES.find((t) => t.value === normalizedStatus) || ATTENDANCE_TYPES[0];
  }

  function getEmployeeMonthStats(employeeId: number) {
    const stats: Record<string, number> = {};
    ATTENDANCE_TYPES.forEach((t) => { stats[t.value] = 0; });
    Object.entries(attendanceData).forEach(([key, status]) => {
      if (key.startsWith(`${employeeId}-`)) {
        const normalizedStatus = normalizeAttendanceStatus(status);
        stats[normalizedStatus] = (stats[normalizedStatus] || 0) + 1;
      }
    });
    return stats;
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mb-4"></div>
          <p className="text-lg text-gray-600">جاري التحميل...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="bg-gradient-to-l from-blue-700 via-blue-600 to-blue-800 text-white shadow-lg">
        <div className="max-w-full mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold">🏗️ نظام إجازات قسم المساحة</h1>
              <p className="text-blue-100 text-sm mt-1">إدارة الحضور والإجازات التلقائية</p>
            </div>
            <div className="flex gap-3 items-center">
              <button
                onClick={() => { setShowOvertimeModal(true); setOvertimeDate(new Date().toISOString().split('T')[0]); }}
                className="bg-yellow-400 hover:bg-yellow-300 text-gray-900 px-4 py-2 rounded-lg font-bold text-sm shadow-md transition flex items-center gap-2"
              >
                🌃 سهر / بدل سهرة
              </button>
              <button
                onClick={async () => {
                  setLoading(true);
                  await Promise.allSettled([fetchEmployees(), fetchVacations(), fetchTracker(), fetchAttendance(selectedMonth)]);
                  setLoading(false);
                  showMessage("تم تحديث البيانات ✅", "success");
                }}
                className="bg-white/15 hover:bg-white/25 text-white px-4 py-2 rounded-lg font-bold text-sm shadow-md transition"
              >
                🔄 تحديث
              </button>
              <div className="bg-blue-900/30 rounded-lg px-3 py-2 text-center">
                <p className="text-xs text-blue-200">الموظفين</p>
                <p className="text-xl font-bold">{employees.length}</p>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Message */}
      {message && (
        <div className={`fixed top-4 left-1/2 -translate-x-1/2 z-50 px-6 py-3 rounded-lg shadow-lg text-white font-medium ${
          message.type === "success" ? "bg-green-500" : "bg-red-500"
        }`}>
          {message.text}
        </div>
      )}

      {/* Navigation Tabs */}
      <nav className="bg-white shadow-sm border-b sticky top-0 z-40">
        <div className="max-w-full mx-auto px-4">
          <div className="flex gap-1 overflow-x-auto">
            {[
              { key: "tracker" as TabType, label: "📊 رصيد الإجازات" },
              { key: "attendance-sheet" as TabType, label: "📅 شيت الحضور" },
              { key: "vacations" as TabType, label: "📋 الإجازات النظامية" },
              { key: "employees" as TabType, label: "👥 الموظفين" },
              { key: "add-vacation" as TabType, label: "➕ إجازة نظامية" },
              { key: "add-employee" as TabType, label: "🆕 إضافة موظف" },
              { key: "reports" as TabType, label: "📈 التقارير" },
              { key: "settings" as TabType, label: "⚙️ الإعدادات" },
              { key: "install" as TabType, label: "📲 تثبيت التطبيق" },
            ].map((tab) => (
              <button
                key={tab.key}
                onClick={() => {
                  setActiveTab(tab.key);
                  if (tab.key === "add-employee") {
                    setEditingEmpId(null);
                    setEmpName("");
                    setEmpJobTitle("مساح");
                    setEmpPhone("");
                    setEmpWorkCycle("12");
                    setEmpCycleType("fixed");
                  }
                  if (tab.key === "tracker") fetchTracker();
                }}
                className={`px-4 py-3 text-sm font-medium whitespace-nowrap border-b-2 transition-colors ${
                  activeTab === tab.key
                    ? "border-blue-600 text-blue-600 bg-blue-50"
                    : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </nav>

      <main className="max-w-full mx-auto px-4 py-4">

        {/* ==================== TRACKER ==================== */}
        {activeTab === "tracker" && (
          <div className="space-y-4">
            {/* Vacation rules */}
            <div className="space-y-3">
              {/* النظام العادي */}
              <div className="bg-gradient-to-l from-amber-50 to-orange-50 border-2 border-amber-300 rounded-xl p-4">
                <div className="flex items-center gap-2 mb-3">
                  <span className="text-2xl">📋</span>
                  <h3 className="font-bold text-amber-900 text-lg">نظام الإجازات العادي</h3>
                </div>
                <div className="overflow-hidden rounded-xl border border-amber-200 bg-white">
                  <div className="grid grid-cols-3 bg-amber-100/70 text-center text-sm font-bold text-amber-900">
                    <div className="border-l border-amber-200 px-3 py-3">المرحلة</div>
                    <div className="border-l border-amber-200 px-3 py-3">الأيام</div>
                    <div className="px-3 py-3">الحساب</div>
                  </div>
                  {GRADUATED_TIERS.map((tier, index) => (
                    <div key={tier.stage} className={`grid grid-cols-3 text-center text-sm ${index !== GRADUATED_TIERS.length - 1 ? "border-b border-amber-100" : ""}`}>
                      <div className="border-l border-amber-100 px-3 py-3 font-bold text-slate-800">{tier.stage}</div>
                      <div className="border-l border-amber-100 px-3 py-3 text-slate-700">{tier.days}</div>
                      <div className="px-3 py-3 font-medium text-amber-800">{tier.rate}</div>
                    </div>
                  ))}
                </div>
                <p className="text-xs text-amber-700 text-center mt-2">💡 يتم احتساب أول 12 يوم كمرحلة مستقلة تمنح 3 أيام إجازة، وبعدها يبدأ الحساب بالمعدلات التالية.</p>
              </div>

              <div className="bg-gradient-to-l from-violet-50 to-fuchsia-50 border-2 border-violet-200 rounded-xl p-4">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-2xl">🌃</span>
                  <h4 className="font-bold text-violet-900 text-lg">قواعد السهر والعارضة</h4>
                </div>
                <div className="grid gap-2 md:grid-cols-2 text-sm">
                  <div className="rounded-lg border border-violet-200 bg-white p-3 text-violet-800">
                    <p className="font-bold">سهر</p>
                    <p className="text-xs mt-1">كل يوم <strong>سهر</strong> يتحسب <strong>يوم حضور</strong> + يضيف <strong>يوم بدل سهرة</strong> للموظف.</p>
                  </div>
                  <div className="rounded-lg border border-yellow-200 bg-white p-3 text-yellow-800">
                    <p className="font-bold">العارضة</p>
                    <p className="text-xs mt-1">العارضة بقت نوعين منفصلين: <strong>عارضة حضور</strong> أو <strong>عارضة إجازة</strong>، وانت بتختار النوع مباشرة من الشيت.</p>
                  </div>
                </div>
              </div>

              {/* النظام المتغير */}
              <div className="bg-gradient-to-l from-indigo-50 to-purple-50 border-2 border-indigo-200 rounded-xl p-4">
                <div className="flex items-center gap-3 mb-3">
                  <span className="text-2xl">📈</span>
                  <h4 className="font-bold text-indigo-800 text-lg">النظام المتغير (الذكي)</h4>
                  <span className="text-xs bg-indigo-600 text-white px-2 py-0.5 rounded-full">اختياري</span>
                </div>
                <div className="flex items-center gap-2 justify-center flex-wrap text-sm">
                  <span className="bg-teal-100 text-teal-800 px-3 py-1 rounded-full font-bold">12 يوم → 3</span>
                  <span className="text-indigo-400">→</span>
                  <span className="bg-orange-100 text-orange-800 px-3 py-1 rounded-full font-bold">18 يوم → 4</span>
                  <span className="text-indigo-400">→</span>
                  <span className="bg-purple-100 text-purple-800 px-3 py-1 rounded-full font-bold">25 يوم → 5</span>
                  <span className="text-indigo-400">→</span>
                  <span className="bg-indigo-100 text-indigo-800 px-3 py-1 rounded-full font-bold">🔄 يعيد</span>
                </div>
                <p className="text-xs text-indigo-700 text-center mt-2">ينتقل تلقائياً بين المراحل ثم يعيد الدورة من جديد</p>
              </div>
            </div>

            {/* Employee Tracker Cards */}
            {trackerData.length === 0 ? (
              <div className="bg-white rounded-xl shadow-sm border p-12 text-center text-gray-500">
                <p className="text-4xl mb-3">👤</p>
                <p className="text-lg">أضف موظفين وسجل حضورهم أولاً</p>
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {trackerData.map((emp) => {
                  const progressPercent = emp.progressPct || 0;
                  const hasVacationReady = emp.vacationBalance > 0;
                  const hasSaharReady = emp.saharBalance > 0;
                  const isReady = hasVacationReady || hasSaharReady;
                  const isVariable = emp.cycleType === "variable";
                  const isGraduated = emp.cycleType === "graduated";
                  const currentStageInfo = isVariable ? VARIABLE_STAGES[emp.currentStage] : null;

                  const getCycleBadge = () => {
                    if (isGraduated) {
                      return <div className="px-3 py-1 rounded-full text-xs font-bold bg-gradient-to-l from-amber-500 to-orange-500 text-white shadow-sm">📋 نظام عادي</div>;
                    }
                    if (isVariable) {
                      return <div className="px-3 py-1 rounded-full text-xs font-bold bg-gradient-to-l from-indigo-500 to-purple-500 text-white shadow-sm">📈 نظام متغير</div>;
                    }
                    return <div className={`px-3 py-1 rounded-full text-xs font-bold border ${getWorkDaysBadge(emp.workCycle)}`}>نظام {emp.workCycle} يوم</div>;
                  };

                  return (
                    <div key={emp.employeeId} className={`bg-white rounded-xl shadow-sm border overflow-hidden ${isReady ? "ring-2 ring-green-400" : ""} ${isGraduated ? "ring-1 ring-amber-300" : isVariable ? "ring-1 ring-indigo-300" : ""}`}>
                      {/* Card Header */}
                      <div className={`p-4 ${isReady ? "bg-green-50 border-b border-green-200" : isGraduated ? "bg-gradient-to-l from-amber-50 to-orange-50 border-b" : isVariable ? "bg-gradient-to-l from-indigo-50 to-purple-50 border-b" : "bg-gray-50 border-b"}`}>
                        <div className="flex items-center justify-between">
                          <div>
                            <h3 className="font-bold text-lg text-gray-900">{emp.name}</h3>
                            <p className="text-sm text-gray-500">{emp.jobTitle || "مساح"}</p>
                          </div>
                          {getCycleBadge()}
                        </div>
                        {isVariable && currentStageInfo && (
                          <div className="mt-2 flex items-center justify-between text-xs">
                            <span className={`${currentStageInfo.text} font-bold`}>
                              {currentStageInfo.label}: {currentStageInfo.workDays} يوم → {currentStageInfo.vacationDays} إجازة
                            </span>
                            {emp.completedSuperCycles > 0 && (
                              <span className="text-indigo-600 font-medium">دورة كاملة: {emp.completedSuperCycles} 🔄</span>
                            )}
                          </div>
                        )}
                        {isGraduated && emp.currentStageLabel && (
                          <div className="mt-2 text-xs">
                            <span className="text-amber-700 font-bold">{emp.currentStageLabel}</span>
                            {emp.earnedVacationDays > 0 && (
                              <span className="mr-2 text-amber-600">• إجازات مستحقة: {emp.earnedVacationDays}</span>
                            )}
                          </div>
                        )}
                        {isReady && (
                          <div className="mt-2 bg-green-100 text-green-800 px-3 py-2 rounded-lg text-sm font-bold text-center animate-pulse">
                            🎉 {hasVacationReady ? `رصيد الإجازات: ${emp.vacationBalance} يوم` : ""}{hasVacationReady && hasSaharReady ? " • " : ""}{hasSaharReady ? `رصيد بدل السهرة: ${emp.saharBalance} يوم` : ""}
                          </div>
                        )}
                      </div>

                      {/* Graduated Tiers Progress */}
                      {isGraduated && (
                        <div className="px-4 pt-3">
                          <p className="text-xs font-bold text-gray-600 mb-2">النظام المتدرج:</p>
                          <div className="flex gap-1">
                            {GRADUATED_TIERS.map((tier, idx) => {
                              const totalDaysMap = [12, 18, 25, Infinity];
                              const tierFrom = idx === 0 ? 0 : totalDaysMap[idx - 1];
                              const tierTo = totalDaysMap[idx];
                              const isDone = emp.totalPresent >= tierTo;
                              const isCurrent = emp.totalPresent >= tierFrom && emp.totalPresent < tierTo;
                              return (
                                <div key={idx} className="flex-1 text-center">
                                  <div className={`h-2 rounded-full ${
                                    isDone ? "bg-green-500" : isCurrent ? "bg-gradient-to-l from-amber-400 to-orange-500" : "bg-gray-200"
                                  }`}></div>
                                  <p className={`text-center text-[9px] mt-1 leading-tight ${isCurrent ? "text-amber-700 font-bold" : isDone ? "text-green-600" : "text-gray-400"}`}>
                                    {tier.emoji}
                                  </p>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* Variable Cycle Stages Progress */}
                      {isVariable && (
                        <div className="px-4 pt-3">
                          <p className="text-xs font-bold text-gray-600 mb-2">مسار الدورة المتغيرة:</p>
                          <div className="flex gap-1">
                            {VARIABLE_STAGES.map((stage, idx) => {
                              const isDone = idx < emp.currentStage || (idx === emp.currentStage && emp.isStageComplete);
                              const isCurrent = idx === emp.currentStage && !emp.isStageComplete;
                              return (
                                <div key={idx} className="flex-1">
                                  <div className={`h-2 rounded-full ${
                                    isDone ? "bg-green-500" : isCurrent ? `bg-gradient-to-l ${stage.color}` : "bg-gray-200"
                                  }`}></div>
                                  <p className={`text-center text-[10px] mt-1 ${
                                    isCurrent ? `${stage.text} font-bold` : isDone ? "text-green-600" : "text-gray-400"
                                  }`}>
                                    {isDone ? "✓" : isCurrent ? `${emp.currentCycleDays}/${stage.workDays}` : stage.workDays}
                                  </p>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* Progress Bar */}
                      <div className="px-4 pt-4">
                        <div className="flex justify-between text-sm mb-1">
                          <span className="text-gray-600">
                            {isGraduated
                              ? "التقدم للمرحلة الحالية"
                              : isVariable ? "التقدم في المرحلة الحالية" : "الدورة الحالية"
                            }
                          </span>
                          <span className={`font-bold ${
                            isGraduated ? "text-amber-700" :
                            isVariable && currentStageInfo ? currentStageInfo.text : "text-blue-700"
                          }`}>
                            {isGraduated && emp.totalPresent >= 12
                              ? `${emp.currentCycleDays.toFixed(1)} / ${emp.workCycle} يوم`
                              : `${emp.currentCycleDays} / ${emp.workCycle} يوم`
                            }
                          </span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-4 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${
                              isGraduated ? "bg-gradient-to-l from-amber-500 to-orange-500" :
                              isVariable && currentStageInfo
                                ? `bg-gradient-to-l ${currentStageInfo.color}`
                                : progressPercent >= 100 ? "bg-green-500" : progressPercent >= 75 ? "bg-blue-500" : progressPercent >= 50 ? "bg-yellow-500" : "bg-gray-400"
                            }`}
                            style={{ width: `${progressPercent}%` }}
                          ></div>
                        </div>
                        <p className="text-xs text-gray-500 mt-1 text-center">
                          {emp.daysToNextVacation > 0 && !emp.isStageComplete
                            ? `باقي ${emp.daysToNextVacation} يوم للإجازة القادمة`
                            : emp.isStageComplete
                            ? "🎉 تستحق إجازة الآن!"
                            : "✅ الدورة مكتملة"
                          }
                        </p>
                      </div>

                      {/* Stats Grid */}
                      <div className="p-4 grid grid-cols-2 gap-2">
                        <div className="bg-green-50 rounded-lg p-2 text-center border border-green-100">
                          <p className="text-xs text-green-600">إجمالي الحضور المحسوب</p>
                          <p className="text-xl font-bold text-green-800">{emp.totalPresent}</p>
                        </div>
                        <div className={`rounded-lg p-2 text-center border ${isVariable ? "bg-indigo-50 border-indigo-100" : "bg-blue-50 border-blue-100"}`}>
                          <p className={`text-xs ${isVariable ? "text-indigo-600" : "text-blue-600"}`}>
                            {isVariable ? "المراحل المكتملة" : "الدورات المكتملة"}
                          </p>
                          <p className={`text-xl font-bold ${isVariable ? "text-indigo-800" : "text-blue-800"}`}>
                            {isVariable ? emp.completedStages : emp.completedCycles}
                          </p>
                        </div>
                        <div className="bg-emerald-50 rounded-lg p-2 text-center border border-emerald-100">
                          <p className="text-xs text-emerald-600">إجازات مستحقة</p>
                          <p className="text-xl font-bold text-emerald-800">{emp.earnedVacationDays} يوم</p>
                        </div>
                        <div className="bg-amber-50 rounded-lg p-2 text-center border border-amber-100">
                          <p className="text-xs text-amber-600">إجازات مأخوذة</p>
                          <p className="text-xl font-bold text-amber-800">{emp.vacationDaysTaken} يوم</p>
                        </div>
                      </div>

                      {/* Vacation Balances */}
                      <div className="px-4 pb-3 space-y-2">
                        <div className={`rounded-lg p-3 text-center font-bold text-lg ${
                          emp.vacationBalance > 0
                            ? "bg-green-100 text-green-800 border border-green-300"
                            : emp.vacationBalance === 0
                            ? "bg-gray-100 text-gray-600 border border-gray-200"
                            : "bg-red-100 text-red-800 border border-red-300"
                        }`}>
                          رصيد الإجازات: {emp.vacationBalance} يوم
                        </div>
                        <div className={`rounded-lg p-3 text-center font-bold ${
                          emp.saharBalance > 0
                            ? "bg-violet-100 text-violet-800 border border-violet-300"
                            : emp.saharBalance === 0
                            ? "bg-gray-100 text-gray-600 border border-gray-200"
                            : "bg-red-100 text-red-800 border border-red-300"
                        }`}>
                          رصيد بدل السهرة: {emp.saharBalance} يوم
                        </div>
                      </div>

                      {/* Other Leave Types */}
                      <div className="px-4 pb-4">
                        <div className="flex flex-wrap gap-1">
                          {emp.casualPresentDays > 0 && (
                            <span className="text-xs bg-lime-100 text-lime-800 px-2 py-1 rounded-full">🟡 عارضة حضور: {emp.casualPresentDays}</span>
                          )}
                          {emp.casualVacationDays > 0 && (
                            <span className="text-xs bg-yellow-100 text-yellow-800 px-2 py-1 rounded-full">🏖️ عارضة إجازة: {emp.casualVacationDays}</span>
                          )}
                          {emp.saharDays > 0 && (
                            <span className="text-xs bg-violet-100 text-violet-800 px-2 py-1 rounded-full">🌃 سهر: {emp.saharDays}</span>
                          )}
                          {emp.sickLeave > 0 && (
                            <span className="text-xs bg-red-100 text-red-800 px-2 py-1 rounded-full">🤒 مرضي: {emp.sickLeave}</span>
                          )}
                          {emp.officialLeave > 0 && (
                            <span className="text-xs bg-cyan-100 text-cyan-800 px-2 py-1 rounded-full">🏛️ رسمية: {emp.officialLeave}</span>
                          )}
                          {emp.annualLeave > 0 && (
                            <span className="text-xs bg-pink-100 text-pink-800 px-2 py-1 rounded-full">🎉 سنوية: {emp.annualLeave}</span>
                          )}
                          {emp.absent > 0 && (
                            <span className="text-xs bg-gray-200 text-gray-800 px-2 py-1 rounded-full">❌ غياب: {emp.absent} يوم (يخصم {emp.absentPenalty} من الحضور)</span>
                          )}
                          {emp.unpaidLeave > 0 && (
                            <span className="text-xs bg-orange-100 text-orange-800 px-2 py-1 rounded-full">💰 بدون مرتب: {emp.unpaidLeave}</span>
                          )}
                          {emp.nightOvertime > 0 && (
                            <span className="text-xs bg-indigo-100 text-indigo-800 px-2 py-1 rounded-full">🌙 بدل سهر مستخدم: {emp.nightOvertime}</span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ==================== ATTENDANCE SHEET ==================== */}
        {activeTab === "attendance-sheet" && (
          <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
            <div className="p-4 border-b bg-gray-50 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-xl font-bold text-gray-800">📅 شيت الحضور والغياب اليومي</h2>
              <div className="flex items-center gap-3">
                <input
                  type="month"
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
                />
                <button
                  onClick={saveAttendance}
                  disabled={savingAttendance}
                  className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm hover:bg-green-700 transition disabled:opacity-50"
                >
                  {savingAttendance ? "جاري الحفظ..." : "💾 حفظ التغييرات"}
                </button>
              </div>
            </div>

            {/* Legend */}
            <div className="px-4 py-2 bg-blue-50 border-b flex flex-wrap gap-2 items-center">
              <span className="text-xs font-medium text-gray-600">الحالات:</span>
              {ATTENDANCE_TYPES.map((type) => (
                <span key={type.value} className={`px-2 py-0.5 rounded-full text-xs font-medium border ${type.color}`}>
                  {type.emoji} {type.label}
                </span>
              ))}
            </div>

            {employees.length === 0 ? (
              <div className="p-12 text-center text-gray-500">
                <p className="text-4xl mb-3">👤</p>
                <p className="text-lg">أضف موظفين أولاً</p>
                <button onClick={() => setActiveTab("add-employee")} className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition">
                  إضافة موظف جديد
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm border-collapse">
                  <thead className="bg-gray-100 sticky top-0">
                    <tr>
                      <th className="px-3 py-2 text-right font-semibold text-gray-700 border-b border-l sticky right-0 bg-gray-100 z-10 min-w-[130px]">
                        الموظف
                      </th>
                      {getDaysInMonth(selectedMonth).map((day) => (
                        <th key={day} className={`px-1 py-2 text-center font-semibold border-b border-l min-w-[70px] ${isFriday(selectedMonth, day) ? "bg-red-50 text-red-700" : "text-gray-700"}`}>
                          <div className="text-xs">{getDayName(selectedMonth, day)}</div>
                          <div>{day}</div>
                        </th>
                      ))}
                      <th className="px-3 py-2 text-center font-semibold text-gray-700 border-b min-w-[80px]">الإجمالي</th>
                    </tr>
                  </thead>
                  <tbody>
                    {employees.map((emp) => {
                      const stats = getEmployeeMonthStats(emp.id);
                      return (
                        <tr key={emp.id} className="hover:bg-gray-50">
                          <td className="px-3 py-2 border-b border-l sticky right-0 bg-white z-10 font-medium">
                            <div>{emp.name}</div>
                            <div className="text-xs text-gray-400">{emp.jobTitle} • {emp.cycleType === "variable" ? "📈 متغير" : emp.cycleType === "graduated" ? "📋 عادي" : `${emp.workCycle} يوم`}</div>
                          </td>
                          {getDaysInMonth(selectedMonth).map((day) => {
                            const date = formatDate(selectedMonth, day);
                            const key = `${emp.id}-${date}`;
                            const currentStatus = attendanceData[key] || "";
                            const type = currentStatus ? getAttendanceType(currentStatus) : null;
                            const friday = isFriday(selectedMonth, day);
                            return (
                              <td key={day} className={`px-1 py-1 border-b border-l text-center ${friday ? "bg-red-50" : ""}`}>
                                <select
                                  value={currentStatus}
                                  onChange={(e) => handleAttendanceChange(emp.id, date, e.target.value)}
                                  className={`w-full text-xs p-1 rounded border cursor-pointer ${type ? type.color : "bg-white border-gray-200"}`}
                                >
                                  <option value="">-</option>
                                  {ATTENDANCE_TYPES.map((t) => (
                                    <option key={t.value} value={t.value}>{t.emoji} {t.label}</option>
                                  ))}
                                </select>
                              </td>
                            );
                          })}
                          <td className="px-2 py-1 border-b text-center">
                            <div className="flex flex-wrap justify-center gap-1">
                              {stats["حاضر"] > 0 && <span className="text-xs bg-green-100 text-green-800 px-1 rounded">✅{stats["حاضر"]}</span>}
                              {stats["سهر"] > 0 && <span className="text-xs bg-violet-100 text-violet-800 px-1 rounded">🌃{stats["سهر"]}</span>}
                              {stats["عارضة حضور"] > 0 && <span className="text-xs bg-lime-100 text-lime-800 px-1 rounded">🟡{stats["عارضة حضور"]}</span>}
                              {stats["عارضة إجازة"] > 0 && <span className="text-xs bg-yellow-100 text-yellow-800 px-1 rounded">🏖️{stats["عارضة إجازة"]}</span>}
                              {stats["غياب"] > 0 && <span className="text-xs bg-gray-200 text-gray-800 px-1 rounded">❌{stats["غياب"]}</span>}
                              {stats["إجازة مرضية"] > 0 && <span className="text-xs bg-red-100 text-red-800 px-1 rounded">🤒{stats["إجازة مرضية"]}</span>}
                              {stats["إجازة رسمية"] > 0 && <span className="text-xs bg-cyan-100 text-cyan-800 px-1 rounded">🏛️{stats["إجازة رسمية"]}</span>}
                              {stats["إجازة سنوية"] > 0 && <span className="text-xs bg-pink-100 text-pink-800 px-1 rounded">🎉{stats["إجازة سنوية"]}</span>}
                              {stats["بدون مرتب"] > 0 && <span className="text-xs bg-orange-100 text-orange-800 px-1 rounded">💰{stats["بدون مرتب"]}</span>}
                              {stats["إجازة اعتيادية"] > 0 && <span className="text-xs bg-blue-100 text-blue-800 px-1 rounded">🏠{stats["إجازة اعتيادية"]}</span>}
                              {stats["بدل سهرة"] > 0 && <span className="text-xs bg-indigo-100 text-indigo-800 px-1 rounded">🌙{stats["بدل سهرة"]}</span>}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ==================== VACATIONS TABLE ==================== */}
        {activeTab === "vacations" && (
          <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
            <div className="p-4 border-b bg-gray-50 flex items-center justify-between">
              <h2 className="text-xl font-bold text-gray-800">📋 جدول الإجازات النظامية</h2>
              <span className="text-sm text-gray-500">إجمالي: {vacations.length}</span>
            </div>
            {vacations.length === 0 ? (
              <div className="p-12 text-center text-gray-500">
                <p className="text-4xl mb-3">📭</p>
                <p className="text-lg">لا توجد إجازات نظامية مسجلة</p>
                <button onClick={() => setActiveTab("add-vacation")} className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition">
                  إضافة إجازة
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-100">
                    <tr>
                      <th className="px-4 py-3 text-right font-semibold text-gray-700">#</th>
                      <th className="px-4 py-3 text-right font-semibold text-gray-700">الموظف</th>
                      <th className="px-4 py-3 text-center font-semibold text-gray-700">أيام العمل</th>
                      <th className="px-4 py-3 text-center font-semibold text-gray-700">أيام الإجازة</th>
                      <th className="px-4 py-3 text-right font-semibold text-gray-700">بداية العمل</th>
                      <th className="px-4 py-3 text-right font-semibold text-gray-700">نهاية العمل</th>
                      <th className="px-4 py-3 text-right font-semibold text-gray-700">بداية الإجازة</th>
                      <th className="px-4 py-3 text-right font-semibold text-gray-700">نهاية الإجازة</th>
                      <th className="px-4 py-3 text-center font-semibold text-gray-700">الحالة</th>
                      <th className="px-4 py-3 text-right font-semibold text-gray-700">ملاحظات</th>
                      <th className="px-4 py-3 text-center font-semibold text-gray-700">إجراءات</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {vacations.map((vac, i) => (
                      <tr key={vac.id} className="hover:bg-gray-50">
                        <td className="px-4 py-3 text-gray-500">{i + 1}</td>
                        <td className="px-4 py-3 font-medium">{vac.employeeName}</td>
                        <td className="px-4 py-3 text-center">
                          <span className={`px-2 py-1 rounded-full text-xs font-bold border ${getWorkDaysBadge(vac.workDays)}`}>{vac.workDays} يوم</span>
                        </td>
                        <td className="px-4 py-3 text-center">
                          <span className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-xs font-bold">{vac.vacationDays} أيام</span>
                        </td>
                        <td className="px-4 py-3 text-gray-600">{vac.startDate}</td>
                        <td className="px-4 py-3 text-gray-600">{vac.endDate}</td>
                        <td className="px-4 py-3 text-gray-600">{vac.vacationStartDate || "-"}</td>
                        <td className="px-4 py-3 text-gray-600">{vac.vacationEndDate || "-"}</td>
                        <td className="px-4 py-3 text-center">
                          {editingVacId === vac.id ? (
                            <div className="flex flex-col gap-1">
                              <select value={editVacStatus} onChange={(e) => setEditVacStatus(e.target.value)} className="text-xs border rounded px-1 py-1">
                                <option value="مجدولة">مجدولة</option>
                                <option value="جارية">جارية</option>
                                <option value="منتهية">منتهية</option>
                              </select>
                              <div className="flex gap-1">
                                <button onClick={() => handleUpdateVacationStatus(vac.id, editVacStatus)} className="text-xs bg-green-500 text-white px-2 py-0.5 rounded">حفظ</button>
                                <button onClick={() => setEditingVacId(null)} className="text-xs bg-gray-300 text-gray-700 px-2 py-0.5 rounded">إلغاء</button>
                              </div>
                            </div>
                          ) : (
                            <button onClick={() => { setEditingVacId(vac.id); setEditVacStatus(vac.status); }}
                              className={`px-2 py-1 rounded-full text-xs font-medium cursor-pointer hover:opacity-80 ${getStatusColor(vac.status)}`}>
                              {vac.status}
                            </button>
                          )}
                        </td>
                        <td className="px-4 py-3 text-gray-500 text-xs max-w-[150px] truncate">{vac.notes || "-"}</td>
                        <td className="px-4 py-3 text-center">
                          <button onClick={() => handleDeleteVacation(vac.id)} className="text-red-500 hover:text-red-700 text-xs font-medium">🗑️ حذف</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ==================== EMPLOYEES ==================== */}
        {activeTab === "employees" && (
          <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
            <div className="p-4 border-b bg-gray-50 flex items-center justify-between">
              <h2 className="text-xl font-bold text-gray-800">👥 قائمة الموظفين</h2>
              <button onClick={() => setActiveTab("add-employee")} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 transition">
                ➕ إضافة موظف
              </button>
            </div>
            {employees.length === 0 ? (
              <div className="p-12 text-center text-gray-500">
                <p className="text-4xl mb-3">👤</p>
                <p className="text-lg">لا يوجد موظفين</p>
              </div>
            ) : (
              <div className="grid gap-3 p-4 md:grid-cols-2 lg:grid-cols-3">
                {employees.map((emp) => {
                  const t = trackerData.find((x) => x.employeeId === emp.id);
                  return (
                    <div key={emp.id} className="border rounded-xl p-4 hover:shadow-md transition bg-white">
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <h3 className="font-bold text-gray-900 text-lg">{emp.name}</h3>
                          <p className="text-sm text-gray-500">{emp.jobTitle || "مساح"}</p>
                          {emp.phone && <p className="text-sm text-gray-400 mt-1">📱 {emp.phone}</p>}
                        </div>
                        <div className="flex gap-1">
                          <button onClick={() => startEditEmployee(emp)} className="text-blue-500 hover:text-blue-700 text-sm px-2 py-1 rounded hover:bg-blue-50">✏️</button>
                          <button onClick={() => handleDeleteEmployee(emp.id)} className="text-red-500 hover:text-red-700 text-sm px-2 py-1 rounded hover:bg-red-50">🗑️</button>
                        </div>
                      </div>
                      <div className="border-t pt-2 mt-2 space-y-2">
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-500">نظام العمل:</span>
                          {emp.cycleType === "variable" ? (
                            <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-gradient-to-l from-indigo-500 to-purple-500 text-white">📈 متغير</span>
                          ) : emp.cycleType === "graduated" ? (
                            <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-gradient-to-l from-amber-500 to-orange-500 text-white">📋 عادي</span>
                          ) : (
                            <span className={`px-2 py-0.5 rounded-full text-xs font-bold border ${getWorkDaysBadge(emp.workCycle)}`}>
                              {emp.workCycle} يوم → {getVacationDays(emp.workCycle)} إجازة
                            </span>
                          )}
                        </div>
                        {t && (
                          <>
                            <div className="flex justify-between text-sm">
                              <span className="text-gray-500">الدورة الحالية:</span>
                              <span className="font-bold">
                                {t.cycleType === "graduated" && t.totalPresent < 12 ? `${t.totalPresent} / 12` : `${t.currentCycleDays} / ${t.workCycle}`}
                              </span>
                            </div>
                            <div className="flex justify-between text-sm">
                              <span className="text-gray-500">رصيد الإجازات:</span>
                              <span className={`font-bold ${t.vacationBalance > 0 ? "text-green-600" : "text-gray-600"}`}>{t.vacationBalance} يوم</span>
                            </div>
                            <div className="flex justify-between text-sm">
                              <span className="text-gray-500">بدل السهرة:</span>
                              <span className={`font-bold ${t.saharBalance > 0 ? "text-violet-600" : "text-gray-600"}`}>{t.saharBalance} يوم</span>
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ==================== ADD VACATION ==================== */}
        {activeTab === "add-vacation" && (
          <div className="bg-white rounded-xl shadow-sm border overflow-hidden max-w-2xl mx-auto">
            <div className="p-4 border-b bg-gray-50">
              <h2 className="text-xl font-bold text-gray-800">➕ إضافة إجازة نظامية</h2>
            </div>
            <form onSubmit={handleSaveVacation} className="p-6 space-y-5">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">الموظف *</label>
                <select value={vacEmployeeId} onChange={(e) => setVacEmployeeId(e.target.value)} className="w-full border border-gray-300 rounded-lg px-4 py-3 bg-white" required>
                  <option value="">اختر الموظف...</option>
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>{emp.name} - {emp.jobTitle} ({emp.cycleType === "variable" ? "📈 متغير" : emp.cycleType === "graduated" ? "📋 عادي" : `${emp.workCycle} يوم`})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">عدد أيام العمل *</label>
                <select value={vacWorkDays} onChange={(e) => setVacWorkDays(e.target.value)} className="w-full border border-gray-300 rounded-lg px-4 py-3 bg-white" required>
                  <option value="12">12 يوم → 3 أيام إجازة</option>
                  <option value="18">18 يوم → 4 أيام إجازة</option>
                  <option value="25">25 يوم → 5 أيام إجازة</option>
                  <option value="custom">أخرى / إدخال يدوي</option>
                </select>
                {vacWorkDays === "custom" ? (
                  <div className="mt-3 grid grid-cols-2 gap-3 rounded-xl border-2 border-purple-200 bg-purple-50 p-3">
                    <div>
                      <label className="block text-xs font-bold text-purple-800 mb-1">أيام الحضور</label>
                      <input
                        type="number"
                        min="1"
                        max="365"
                        value={vacCustomWorkDays}
                        onChange={(e) => setVacCustomWorkDays(e.target.value)}
                        className="w-full border border-purple-200 rounded-lg px-3 py-2"
                        placeholder="مثال: 30"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-purple-800 mb-1">أيام الإجازة</label>
                      <input
                        type="number"
                        min="1"
                        max="60"
                        value={vacCustomVacationDays}
                        onChange={(e) => setVacCustomVacationDays(e.target.value)}
                        className="w-full border border-purple-200 rounded-lg px-3 py-2"
                        placeholder="مثال: 6"
                        required
                      />
                    </div>
                    <p className="col-span-2 text-xs text-purple-700">مثال: 30 يوم حضور = 6 أيام إجازة، أو 35 يوم حضور = 7 أيام إجازة.</p>
                  </div>
                ) : (
                  <div className="mt-2 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                    <p className="text-sm text-blue-800">✅ أيام الإجازة المستحقة: <span className="font-bold text-lg">{getVacationDays(parseInt(vacWorkDays, 10))} أيام</span></p>
                  </div>
                )}
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">بداية العمل *</label>
                  <input type="date" value={vacStartDate} onChange={(e) => setVacStartDate(e.target.value)} className="w-full border border-gray-300 rounded-lg px-4 py-3" required />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">نهاية العمل *</label>
                  <input type="date" value={vacEndDate} onChange={(e) => setVacEndDate(e.target.value)} className="w-full border border-gray-300 rounded-lg px-4 py-3" required />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">بداية الإجازة</label>
                  <input type="date" value={vacVacStartDate} onChange={(e) => setVacVacStartDate(e.target.value)} className="w-full border border-gray-300 rounded-lg px-4 py-3" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">نهاية الإجازة</label>
                  <input type="date" value={vacVacEndDate} onChange={(e) => setVacVacEndDate(e.target.value)} className="w-full border border-gray-300 rounded-lg px-4 py-3" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">ملاحظات</label>
                <textarea value={vacNotes} onChange={(e) => setVacNotes(e.target.value)} className="w-full border border-gray-300 rounded-lg px-4 py-3" rows={3} placeholder="ملاحظات..." />
              </div>
              <button type="submit" className="w-full bg-blue-600 text-white py-3 rounded-lg font-medium hover:bg-blue-700 transition text-lg">💾 حفظ الإجازة</button>
            </form>
          </div>
        )}

        {/* ==================== ADD EMPLOYEE ==================== */}
        {activeTab === "add-employee" && (
          <div className="bg-white rounded-xl shadow-sm border overflow-hidden max-w-lg mx-auto">
            <div className="p-4 border-b bg-gray-50">
              <h2 className="text-xl font-bold text-gray-800">{editingEmpId ? "✏️ تعديل بيانات الموظف" : "🆕 إضافة موظف جديد"}</h2>
            </div>
            <form onSubmit={handleSaveEmployee} className="p-6 space-y-5">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">اسم الموظف *</label>
                <input type="text" value={empName} onChange={(e) => setEmpName(e.target.value)} className="w-full border border-gray-300 rounded-lg px-4 py-3" placeholder="أدخل اسم الموظف..." required />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">الوظيفة</label>
                <input type="text" value={empJobTitle} onChange={(e) => setEmpJobTitle(e.target.value)} className="w-full border border-gray-300 rounded-lg px-4 py-3" placeholder="مساح" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">رقم الهاتف</label>
                <input type="text" value={empPhone} onChange={(e) => setEmpPhone(e.target.value)} className="w-full border border-gray-300 rounded-lg px-4 py-3" placeholder="رقم الهاتف..." />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">نظام الإجازات *</label>
                <div className="grid grid-cols-3 gap-2 mb-3">
                  <button type="button" onClick={() => setEmpCycleType("graduated")}
                    className={`p-3 rounded-xl border-2 transition ${empCycleType === "graduated" ? "border-amber-500 bg-amber-50" : "border-gray-200 hover:border-gray-300"}`}>
                    <p className="text-sm font-bold">📋 عادي</p>
                    <p className="text-[10px] text-gray-500 mt-1">متدرج</p>
                  </button>
                  <button type="button" onClick={() => setEmpCycleType("fixed")}
                    className={`p-3 rounded-xl border-2 transition ${empCycleType === "fixed" ? "border-blue-500 bg-blue-50" : "border-gray-200 hover:border-gray-300"}`}>
                    <p className="text-sm font-bold">🔵 ثابت</p>
                    <p className="text-[10px] text-gray-500 mt-1">عدد ثابت</p>
                  </button>
                  <button type="button" onClick={() => setEmpCycleType("variable")}
                    className={`p-3 rounded-xl border-2 transition ${empCycleType === "variable" ? "border-indigo-500 bg-indigo-50" : "border-gray-200 hover:border-gray-300"}`}>
                    <p className="text-sm font-bold">📈 متغير</p>
                    <p className="text-[10px] text-gray-500 mt-1">دوري</p>
                  </button>
                </div>

                {empCycleType === "fixed" ? (
                  <>
                    <select value={empWorkCycle} onChange={(e) => setEmpWorkCycle(e.target.value)} className="w-full border border-gray-300 rounded-lg px-4 py-3 bg-white">
                      <option value="12">12 يوم عمل → 3 أيام إجازة</option>
                      <option value="18">18 يوم عمل → 4 أيام إجازة</option>
                      <option value="25">25 يوم عمل → 5 أيام إجازة</option>
                    </select>
                    <div className="mt-2 p-2 bg-blue-50 border border-blue-200 rounded-lg">
                      <p className="text-sm text-blue-800">كل <strong>{empWorkCycle} يوم حضور</strong> يستحق <strong>{getVacationDays(parseInt(empWorkCycle))} أيام إجازة</strong></p>
                    </div>
                  </>
                ) : empCycleType === "variable" ? (
                  <div className="p-3 bg-gradient-to-l from-indigo-50 to-purple-50 border-2 border-indigo-200 rounded-xl">
                    <p className="font-bold text-indigo-800 text-sm mb-2">🔄 النظام المتغير</p>
                    <div className="space-y-1 text-xs text-indigo-700">
                      <p>• يبدأ بـ <strong>12 يوم</strong> → <strong>3 إجازة</strong></p>
                      <p>• بعدها <strong>18 يوم</strong> → <strong>4 إجازة</strong></p>
                      <p>• بعدها <strong>25 يوم</strong> → <strong>5 إجازة</strong></p>
                      <p>• ثم <strong>يعيد الدورة</strong> 🔄</p>
                    </div>
                  </div>
                ) : (
                  <div className="p-3 bg-gradient-to-l from-amber-50 to-orange-50 border-2 border-amber-300 rounded-xl">
                    <p className="font-bold text-amber-900 text-sm mb-2">📋 النظام العادي (المتدرج)</p>
                    <div className="space-y-1 text-xs text-amber-800">
                      <p>🥉 <strong>أول 12 يوم</strong> → <strong>3 أيام إجازة</strong></p>
                      <p>🥈 <strong>من 13-18 يوم</strong> → <strong>كل 4.5 أيام = 1 إجازة</strong></p>
                      <p>🥇 <strong>من 19-25 يوم</strong> → <strong>كل 5 أيام = 1 إجازة</strong></p>
                      <p>🏆 <strong>من 26 فأكثر</strong> → <strong>كل 5 أيام = 1 إجازة</strong></p>
                    </div>
                  </div>
                )}
              </div>
              <div className="flex gap-3">
                <button type="submit" className="flex-1 bg-blue-600 text-white py-3 rounded-lg font-medium hover:bg-blue-700 transition text-lg">
                  💾 {editingEmpId ? "تعديل" : "إضافة"}
                </button>
                {editingEmpId && (
                  <button type="button" onClick={() => { setEditingEmpId(null); setEmpName(""); setEmpJobTitle("مساح"); setEmpPhone(""); setEmpWorkCycle("12"); setEmpCycleType("fixed"); }}
                    className="px-6 bg-gray-200 text-gray-700 py-3 rounded-lg font-medium hover:bg-gray-300 transition">
                    إلغاء
                  </button>
                )}
              </div>
            </form>
          </div>
        )}

        {/* ==================== REPORTS ==================== */}
        {activeTab === "reports" && (
          <div className="space-y-4">
            <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
              <div className="p-4 border-b bg-gray-50 flex items-center justify-between">
                <h2 className="text-xl font-bold text-gray-800">📈 تقرير شامل - {selectedMonth}</h2>
                <input type="month" value={selectedMonth} onChange={(e) => setSelectedMonth(e.target.value)} className="border border-gray-300 rounded-lg px-3 py-2 text-sm" />
              </div>
              {employees.length === 0 ? (
                <div className="p-12 text-center text-gray-500"><p>لا يوجد موظفين</p></div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-100">
                      <tr>
                        <th className="px-4 py-3 text-right font-semibold text-gray-700">الموظف</th>
                        <th className="px-4 py-3 text-center font-semibold text-gray-700">النظام</th>
                        <th className="px-4 py-3 text-center font-semibold text-green-700">✅ حاضر</th>
                        <th className="px-4 py-3 text-center font-semibold text-violet-700">🌃 سهر</th>
                        <th className="px-4 py-3 text-center font-semibold text-lime-700">🟡 عارضة حضور</th>
                        <th className="px-4 py-3 text-center font-semibold text-yellow-700">🏖️ عارضة إجازة</th>
                        <th className="px-4 py-3 text-center font-semibold text-red-700">🤒 مرضي</th>
                        <th className="px-4 py-3 text-center font-semibold text-cyan-700">🏛️ رسمية</th>
                        <th className="px-4 py-3 text-center font-semibold text-pink-700"> سنوية</th>
                        <th className="px-4 py-3 text-center font-semibold text-gray-700">❌ غياب</th>
                        <th className="px-4 py-3 text-center font-semibold text-orange-700">💰 بدون مرتب</th>
                        <th className="px-4 py-3 text-center font-semibold text-blue-700">🏠 اعتيادية</th>
                        <th className="px-4 py-3 text-center font-semibold text-indigo-700">🌙 بدل سهر</th>
                        <th className="px-4 py-3 text-center font-semibold text-emerald-700">الرصيد الكلي</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {employees.map((emp) => {
                        const stats = getEmployeeMonthStats(emp.id);
                        const t = trackerData.find((x) => x.employeeId === emp.id);
                        return (
                          <tr key={emp.id} className="hover:bg-gray-50">
                            <td className="px-4 py-3 font-medium">
                              <div>{emp.name}</div>
                              <div className="text-xs text-gray-400">{emp.jobTitle}</div>
                            </td>
                            <td className="px-4 py-3 text-center">
                              {emp.cycleType === "variable" ? (
                                <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-gradient-to-l from-indigo-500 to-purple-500 text-white">📈 متغير</span>
                              ) : emp.cycleType === "graduated" ? (
                                <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-gradient-to-l from-amber-500 to-orange-500 text-white">📋 عادي</span>
                              ) : (
                                <span className={`px-2 py-0.5 rounded-full text-xs font-bold border ${getWorkDaysBadge(emp.workCycle)}`}>
                                  {emp.workCycle} يوم
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-3 text-center"><span className="bg-green-100 text-green-800 px-2 py-1 rounded-full font-bold">{stats["حاضر"] || 0}</span></td>
                            <td className="px-4 py-3 text-center"><span className="bg-violet-100 text-violet-800 px-2 py-1 rounded-full font-bold">{stats["سهر"] || 0}</span></td>
                            <td className="px-4 py-3 text-center"><span className="bg-lime-100 text-lime-800 px-2 py-1 rounded-full font-bold">{stats["عارضة حضور"] || 0}</span></td>
                            <td className="px-4 py-3 text-center"><span className="bg-yellow-100 text-yellow-800 px-2 py-1 rounded-full font-bold">{stats["عارضة إجازة"] || 0}</span></td>
                            <td className="px-4 py-3 text-center"><span className="bg-red-100 text-red-800 px-2 py-1 rounded-full font-bold">{stats["إجازة مرضية"] || 0}</span></td>
                            <td className="px-4 py-3 text-center"><span className="bg-cyan-100 text-cyan-800 px-2 py-1 rounded-full font-bold">{stats["إجازة رسمية"] || 0}</span></td>
                            <td className="px-4 py-3 text-center"><span className="bg-pink-100 text-pink-800 px-2 py-1 rounded-full font-bold">{stats["إجازة سنوية"] || 0}</span></td>
                            <td className="px-4 py-3 text-center"><span className="bg-gray-200 text-gray-800 px-2 py-1 rounded-full font-bold">{stats["غياب"] || 0}</span></td>
                            <td className="px-4 py-3 text-center"><span className="bg-orange-100 text-orange-800 px-2 py-1 rounded-full font-bold">{stats["بدون مرتب"] || 0}</span></td>
                            <td className="px-4 py-3 text-center"><span className="bg-blue-100 text-blue-800 px-2 py-1 rounded-full font-bold">{stats["إجازة اعتيادية"] || 0}</span></td>
                            <td className="px-4 py-3 text-center"><span className="bg-indigo-100 text-indigo-800 px-2 py-1 rounded-full font-bold">{stats["بدل سهرة"] || 0}</span></td>
                            <td className="px-4 py-3 text-center">
                              <div className="flex flex-col items-center gap-1">
                                <span className={`px-3 py-1 rounded-full font-bold ${t && t.vacationBalance > 0 ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-600"}`}>
                                  إجازات: {t ? t.vacationBalance : 0}
                                </span>
                                <span className={`px-3 py-1 rounded-full text-xs font-bold ${t && t.saharBalance > 0 ? "bg-violet-100 text-violet-800" : "bg-gray-100 text-gray-600"}`}>
                                  بدل سهر: {t ? t.saharBalance : 0}
                                </span>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ==================== SETTINGS ==================== */}
        {activeTab === "settings" && (
          <div className="max-w-5xl mx-auto space-y-5">
            <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
              <div className="p-4 border-b bg-gray-50 flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold text-gray-800">⚙️ إعدادات وتشخيص النظام</h2>
                  <p className="text-sm text-gray-500 mt-1">صفحة محمية لحل مشاكل جلب الموظفين والتراكر والحفظ.</p>
                </div>
                {settingsUnlocked && (
                  <span className="px-3 py-1 rounded-full bg-green-100 text-green-800 text-xs font-bold">مفتوحة ✅</span>
                )}
              </div>


            {!settingsUnlocked ? (
                <form onSubmit={runDiagnostics} className="p-6 max-w-md mx-auto space-y-4">
                  <div className="text-center">
                    <p className="text-4xl mb-2">🔐</p>
                    <p className="font-bold text-gray-800">اكتب كلمة مرور الإعدادات</p>
                    <p className="text-xs text-gray-500 mt-1">كلمة المرور الافتراضية: 1234 ويمكن تغييرها من متغير SETTINGS_PASSWORD.</p>
                  </div>
                  <input
                    type="password"
                    value={settingsPassword}
                    onChange={(e) => setSettingsPassword(e.target.value)}
                    className="w-full border border-gray-300 rounded-xl px-4 py-3 text-center"
                    placeholder="كلمة المرور"
                    autoComplete="current-password"
                  />
                  <button
                    type="submit"
                    disabled={settingsLoading}
                    className="w-full bg-blue-600 text-white py-3 rounded-xl font-bold hover:bg-blue-700 transition disabled:opacity-50"
                  >
                    {settingsLoading ? "جاري الفحص..." : "فتح وتشغيل التشخيص"}
                  </button>
                </form>
              ) : (
              <div className="p-6 space-y-5">
                <div className="bg-gradient-to-l from-green-50 to-emerald-50 border-2 border-green-300 rounded-xl p-4 mb-4">
                  <h3 className="font-bold text-green-900 text-lg mb-3">📊 تنزيل نسخة Excel</h3>
                  <p className="text-sm text-green-800 mb-3">احصل على ملف Excel كامل يحتوي على شيت الحضور والتراكر والتقارير</p>
                  <a
                    href="/نظام_إجازات_قسم_المساحة.xlsx"
                    download
                    className="inline-block px-6 py-3 bg-green-600 text-white rounded-lg font-bold hover:bg-green-700 transition"
                  >
                    📥📥  تنزيل Excel احترافي (ألوان ومعادلات)
                  </a>
                </div>

                <div className="flex flex-wrap gap-3">
                  <button
                    onClick={() => runDiagnostics()}
                    disabled={settingsLoading}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg font-bold hover:bg-blue-700 disabled:opacity-50"
                  >
                    🔄 إعادة التشخيص
                  </button>
                    <button
                      onClick={downloadTroubleshootingCsv}
                      className="px-4 py-2 bg-green-600 text-white rounded-lg font-bold hover:bg-green-700"
                    >
                      📥 تحميل أسباب فشل التراكر Excel/CSV
                    </button>
                    <button
                      onClick={async () => {
                        await Promise.allSettled([fetchEmployees(), fetchVacations(), fetchTracker(), fetchAttendance(selectedMonth)]);
                        showMessage("تم تحديث البيانات من الإعدادات ✅", "success");
                      }}
                      className="px-4 py-2 bg-violet-600 text-white rounded-lg font-bold hover:bg-violet-700"
                    >
                      🚑 تحديث كل البيانات
                    </button>
                    <button
                      onClick={() => { setSettingsUnlocked(false); setSettingsPassword(""); setDiagnostics(null); }}
                      className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg font-bold hover:bg-gray-300"
                    >
                      قفل الإعدادات
                    </button>
                  </div>

                  {diagnostics && (
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                      <div className="rounded-xl border bg-green-50 p-4 text-center">
                        <p className="text-xs text-green-700">قاعدة البيانات</p>
                        <p className="text-2xl font-bold text-green-900">{diagnostics.database.connected ? "متصلة" : "مشكلة"}</p>
                      </div>
                      <div className="rounded-xl border bg-blue-50 p-4 text-center">
                        <p className="text-xs text-blue-700">الموظفين</p>
                        <p className="text-2xl font-bold text-blue-900">{diagnostics.counts.employees}</p>
                      </div>
                      <div className="rounded-xl border bg-amber-50 p-4 text-center">
                        <p className="text-xs text-amber-700">الحضور</p>
                        <p className="text-2xl font-bold text-amber-900">{diagnostics.counts.attendance}</p>
                      </div>
                      <div className="rounded-xl border bg-purple-50 p-4 text-center">
                        <p className="text-xs text-purple-700">الإجازات</p>
                        <p className="text-2xl font-bold text-purple-900">{diagnostics.counts.vacations}</p>
                      </div>
                    </div>
                  )}

                  <div className="bg-red-50 border border-red-200 rounded-xl p-4">
                    <h3 className="font-bold text-red-800 mb-3">🚨 أسباب فشل التراكر وجلب الموظفين وحلولها</h3>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm bg-white rounded-lg overflow-hidden">
                        <thead className="bg-red-100 text-red-900">
                          <tr>
                            {trackerTroubleshootingRows[0].map((head) => (
                              <th key={head} className="px-3 py-2 text-right">{head}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y">
                          {trackerTroubleshootingRows.slice(1).map((row) => (
                            <tr key={row.join("-")} className="hover:bg-red-50/50">
                              {row.map((cell) => (
                                <td key={cell} className="px-3 py-2 text-gray-700">{cell}</td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {diagnostics && (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                      <div className="bg-white border rounded-xl p-4">
                        <h3 className="font-bold text-gray-800 mb-3">📊 حالات الحضور المسجلة</h3>
                        <div className="flex flex-wrap gap-2">
                          {Object.entries(diagnostics.attendanceByStatus).length === 0 ? (
                            <span className="text-sm text-gray-500">لا توجد سجلات حضور</span>
                          ) : Object.entries(diagnostics.attendanceByStatus).map(([status, count]) => (
                            <span key={status} className="px-3 py-1 rounded-full bg-gray-100 text-gray-800 text-sm font-bold">
                              {status}: {count}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div className="bg-white border rounded-xl p-4">
                        <h3 className="font-bold text-gray-800 mb-3">🧪 نتائج الفحص</h3>
                        <ul className="space-y-2 text-sm">
                          <li className={diagnostics.duplicates.length === 0 ? "text-green-700" : "text-red-700"}>
                            {diagnostics.duplicates.length === 0 ? "✅" : "⚠️"} تكرار الحضور: {diagnostics.duplicates.length}
                          </li>
                          <li className={diagnostics.invalidStatuses.length === 0 ? "text-green-700" : "text-red-700"}>
                            {diagnostics.invalidStatuses.length === 0 ? "✅" : "⚠️"} حالات غير معروفة: {diagnostics.invalidStatuses.length}
                          </li>
                          {diagnostics.recommendations.map((item) => (
                            <li key={item} className="text-gray-600">• {item}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ==================== INSTALL GUIDE ==================== */}
        {activeTab === "install" && (
          <div className="max-w-3xl mx-auto space-y-6">
            {/* Header */}
            <div className="bg-gradient-to-l from-blue-600 to-blue-800 text-white rounded-2xl p-6 text-center shadow-lg">
              <p className="text-5xl mb-3">📲</p>
              <h2 className="text-2xl font-bold">ثبت التطبيق على جهازك</h2>
              <p className="text-blue-100 mt-2">عشان تفتحه بسرعة من الشاشة الرئيسية زي أي تطبيق عادي</p>
            </div>

            {/* Android - Chrome */}
            <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
              <div className="bg-green-600 text-white px-6 py-4 flex items-center gap-3">
                <span className="text-3xl">🤖</span>
                <div>
                  <h3 className="text-xl font-bold">على الموبايل Android</h3>
                  <p className="text-green-100 text-sm">باستخدام Google Chrome</p>
                </div>
              </div>
              <div className="p-6 space-y-4">
                <div className="flex gap-4 items-start">
                  <div className="w-10 h-10 rounded-full bg-green-100 text-green-700 flex items-center justify-center font-bold text-lg flex-shrink-0">1</div>
                  <div>
                    <p className="font-bold text-gray-800">افتح التطبيق في Chrome</p>
                    <p className="text-gray-500 text-sm">افتح الرابط ده في متصفح Google Chrome على الموبايل</p>
                  </div>
                </div>
                <div className="flex gap-4 items-start">
                  <div className="w-10 h-10 rounded-full bg-green-100 text-green-700 flex items-center justify-center font-bold text-lg flex-shrink-0">2</div>
                  <div>
                    <p className="font-bold text-gray-800">لو ظهرت رسالة &quot;تثبيت التطبيق&quot; تحت 👇</p>
                    <p className="text-gray-500 text-sm">اضغط على <strong className="text-green-700">&quot;تثبيت الآن&quot;</strong> وخلاص!</p>
                    <div className="mt-2 bg-green-50 border border-green-200 rounded-lg p-3">
                      <p className="text-green-800 text-sm">✅ لو ظهرت الرسالة دي أسفل الشاشة، اضغط عليها مباشرة</p>
                    </div>
                  </div>
                </div>
                <div className="flex gap-4 items-start">
                  <div className="w-10 h-10 rounded-full bg-green-100 text-green-700 flex items-center justify-center font-bold text-lg flex-shrink-0">3</div>
                  <div>
                    <p className="font-bold text-gray-800">لو مظهرتش الرسالة:</p>
                    <div className="mt-2 space-y-2">
                      <div className="flex items-center gap-2 bg-gray-50 rounded-lg p-3">
                        <span className="text-2xl">⋮</span>
                        <p className="text-gray-700 text-sm">اضغط على <strong>النقط التلاتة (⋮)</strong> أعلى يمين Chrome</p>
                      </div>
                      <div className="flex items-center gap-2 bg-gray-50 rounded-lg p-3">
                        <span className="text-2xl">📲</span>
                        <p className="text-gray-700 text-sm">اختار <strong className="text-green-700">&quot;إضافة إلى الشاشة الرئيسية&quot;</strong> أو <strong className="text-green-700">&quot;تثبيت التطبيق&quot;</strong></p>
                      </div>
                      <div className="flex items-center gap-2 bg-gray-50 rounded-lg p-3">
                        <span className="text-2xl">✅</span>
                        <p className="text-gray-700 text-sm">اضغط <strong className="text-green-700">&quot;إضافة&quot;</strong> أو <strong className="text-green-700">&quot;تثبيت&quot;</strong></p>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="bg-green-50 border border-green-200 rounded-xl p-4 text-center">
                  <p className="text-green-800 font-bold">🎉 هيظهر أيقونة التطبيق على الشاشة الرئيسية!</p>
                </div>
              </div>
            </div>

            {/* iPhone - Safari */}
            <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
              <div className="bg-gray-800 text-white px-6 py-4 flex items-center gap-3">
                <span className="text-3xl">🍎</span>
                <div>
                  <h3 className="text-xl font-bold">على الموبايل iPhone</h3>
                  <p className="text-gray-300 text-sm">باستخدام Safari (مهم جداً!)</p>
                </div>
              </div>
              <div className="p-6 space-y-4">
                <div className="bg-red-50 border border-red-200 rounded-lg p-3 mb-4">
                  <p className="text-red-800 text-sm font-bold">⚠️ مهم: لازم تفتح في Safari مش Chrome! الـ iPhone بيثبت التطبيقات من Safari بس</p>
                </div>
                <div className="flex gap-4 items-start">
                  <div className="w-10 h-10 rounded-full bg-gray-200 text-gray-700 flex items-center justify-center font-bold text-lg flex-shrink-0">1</div>
                  <div>
                    <p className="font-bold text-gray-800">افتح الرابط في Safari</p>
                    <p className="text-gray-500 text-sm">لازم يكون متصفح Safari مش أي متصفح تاني</p>
                  </div>
                </div>
                <div className="flex gap-4 items-start">
                  <div className="w-10 h-10 rounded-full bg-gray-200 text-gray-700 flex items-center justify-center font-bold text-lg flex-shrink-0">2</div>
                  <div>
                    <p className="font-bold text-gray-800">اضغط على زر المشاركة</p>
                    <div className="mt-2 bg-blue-50 border border-blue-200 rounded-lg p-3 flex items-center gap-3">
                      <span className="text-4xl">⬆️</span>
                      <p className="text-blue-800 text-sm">السهم اللي طالع لفوق ده <strong>أسفل الشاشة</strong> في النص</p>
                    </div>
                  </div>
                </div>
                <div className="flex gap-4 items-start">
                  <div className="w-10 h-10 rounded-full bg-gray-200 text-gray-700 flex items-center justify-center font-bold text-lg flex-shrink-0">3</div>
                  <div>
                    <p className="font-bold text-gray-800">نزّل تحت في القائمة</p>
                    <div className="mt-2 bg-gray-50 rounded-lg p-3 flex items-center gap-3">
                      <span className="text-2xl">➕</span>
                      <p className="text-gray-700 text-sm">اختار <strong className="text-blue-700">&quot;إضافة إلى الشاشة الرئيسية&quot;</strong> (Add to Home Screen)</p>
                    </div>
                  </div>
                </div>
                <div className="flex gap-4 items-start">
                  <div className="w-10 h-10 rounded-full bg-gray-200 text-gray-700 flex items-center justify-center font-bold text-lg flex-shrink-0">4</div>
                  <div>
                    <p className="font-bold text-gray-800">اضغط &quot;إضافة&quot;</p>
                    <p className="text-gray-500 text-sm">اضغط <strong>&quot;إضافة&quot; (Add)</strong> أعلى يمين الشاشة</p>
                  </div>
                </div>
                <div className="bg-gray-100 border border-gray-300 rounded-xl p-4 text-center">
                  <p className="text-gray-800 font-bold">🎉 هتلاقي أيقونة التطبيق على الشاشة الرئيسية!</p>
                </div>
              </div>
            </div>

            {/* Laptop - Chrome / Edge */}
            <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
              <div className="bg-blue-600 text-white px-6 py-4 flex items-center gap-3">
                <span className="text-3xl">💻</span>
                <div>
                  <h3 className="text-xl font-bold">على اللابتوب / الكمبيوتر</h3>
                  <p className="text-blue-100 text-sm">Chrome أو Edge</p>
                </div>
              </div>
              <div className="p-6 space-y-4">
                {/* Chrome */}
                <div className="border rounded-xl p-4 space-y-3">
                  <h4 className="font-bold text-gray-800 flex items-center gap-2">
                    <span className="text-xl">🌐</span> Google Chrome
                  </h4>
                  <div className="flex gap-4 items-start">
                    <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-sm flex-shrink-0">1</div>
                    <div>
                      <p className="text-gray-700 text-sm">افتح الرابط في Chrome ← بص على <strong>شريط العنوان</strong> (URL bar) أعلى المتصفح</p>
                    </div>
                  </div>
                  <div className="flex gap-4 items-start">
                    <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-sm flex-shrink-0">2</div>
                    <div>
                      <p className="text-gray-700 text-sm">هتلاقي أيقونة <strong>التثبيت 📥</strong> في شريط العنوان على اليمين ← اضغط عليها</p>
                      <div className="mt-2 bg-blue-50 border border-blue-200 rounded-lg p-3">
                        <p className="text-blue-800 text-sm">💡 لو مش ظاهرة، اضغط <strong>النقط التلاتة (⋮)</strong> أعلى اليمين ← اختار <strong>&quot;تثبيت نظام إجازات قسم المساحة&quot;</strong></p>
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-4 items-start">
                    <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-sm flex-shrink-0">3</div>
                    <div>
                      <p className="text-gray-700 text-sm">اضغط <strong className="text-blue-700">&quot;تثبيت&quot; (Install)</strong></p>
                    </div>
                  </div>
                </div>

                {/* Edge */}
                <div className="border rounded-xl p-4 space-y-3">
                  <h4 className="font-bold text-gray-800 flex items-center gap-2">
                    <span className="text-xl">🔷</span> Microsoft Edge
                  </h4>
                  <div className="flex gap-4 items-start">
                    <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-sm flex-shrink-0">1</div>
                    <div>
                      <p className="text-gray-700 text-sm">افتح الرابط في Edge ← اضغط على <strong>النقط التلاتة (...)</strong> أعلى اليمين</p>
                    </div>
                  </div>
                  <div className="flex gap-4 items-start">
                    <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-sm flex-shrink-0">2</div>
                    <div>
                      <p className="text-gray-700 text-sm">اختار <strong className="text-blue-700">&quot;Apps&quot;</strong> ← ثم <strong className="text-blue-700">&quot;Install this site as an app&quot;</strong></p>
                    </div>
                  </div>
                  <div className="flex gap-4 items-start">
                    <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-sm flex-shrink-0">3</div>
                    <div>
                      <p className="text-gray-700 text-sm">اضغط <strong className="text-blue-700">&quot;Install&quot;</strong></p>
                    </div>
                  </div>
                </div>

                <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 text-center">
                  <p className="text-blue-800 font-bold">🎉 التطبيق هيفتح في نافذة مستقلة وهيظهر في Start Menu / Taskbar!</p>
                </div>
              </div>
            </div>

            {/* Benefits */}
            <div className="bg-gradient-to-l from-emerald-50 to-green-50 border border-emerald-200 rounded-xl p-6">
              <h3 className="font-bold text-emerald-800 text-lg mb-4">✨ مميزات التثبيت</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="bg-white rounded-lg p-3 border border-emerald-100 flex items-center gap-3">
                  <span className="text-2xl">⚡</span>
                  <div>
                    <p className="font-bold text-gray-800 text-sm">وصول سريع</p>
                    <p className="text-gray-500 text-xs">افتح من الشاشة الرئيسية مباشرة</p>
                  </div>
                </div>
                <div className="bg-white rounded-lg p-3 border border-emerald-100 flex items-center gap-3">
                  <span className="text-2xl">📱</span>
                  <div>
                    <p className="font-bold text-gray-800 text-sm">شكل تطبيق</p>
                    <p className="text-gray-500 text-xs">بيفتح في شاشة كاملة بدون شريط المتصفح</p>
                  </div>
                </div>
                <div className="bg-white rounded-lg p-3 border border-emerald-100 flex items-center gap-3">
                  <span className="text-2xl">🔔</span>
                  <div>
                    <p className="font-bold text-gray-800 text-sm">أيقونة خاصة</p>
                    <p className="text-gray-500 text-xs">أيقونة التطبيق على جهازك</p>
                  </div>
                </div>
                <div className="bg-white rounded-lg p-3 border border-emerald-100 flex items-center gap-3">
                  <span className="text-2xl">🌐</span>
                  <div>
                    <p className="font-bold text-gray-800 text-sm">أوفلاين</p>
                    <p className="text-gray-500 text-xs">بعض المميزات تشتغل بدون نت</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Current URL */}
            <div className="bg-white rounded-xl shadow-sm border p-4 text-center">
              <p className="text-gray-500 text-sm mb-2">رابط التطبيق (انسخه وابعته لزملاءك):</p>
              <div className="bg-gray-100 rounded-lg p-3 font-mono text-sm text-blue-700 break-all select-all">
                {typeof window !== "undefined" ? window.location.href : ""}
              </div>
              <button
                onClick={() => {
                  if (typeof navigator !== "undefined" && navigator.clipboard) {
                    navigator.clipboard.writeText(window.location.href);
                    showMessage("تم نسخ الرابط ✅", "success");
                  }
                }}
                className="mt-3 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 transition"
              >
                📋 نسخ الرابط
              </button>
            </div>

            {/* Play Store */}
            <div className="bg-gradient-to-l from-green-600 to-green-800 rounded-2xl p-6 text-white text-center">
              <p className="text-4xl mb-3">🚀</p>
              <h3 className="text-xl font-bold mb-2">عايز تنزله على Google Play Store؟</h3>
              <p className="text-green-100 mb-4 text-sm">
                تقدر تحول التطبيق ده لتطبيق أندرويد حقيقي وتنزله على المتجر!
              </p>
              <a
                href="/publish"
                className="inline-block px-6 py-3 bg-white text-green-700 rounded-xl font-bold hover:bg-green-50 transition"
              >
                📖 شوف الدليل الكامل
              </a>
            </div>
          </div>
        )}

      </main>

      {/* Overtime Modal - سهر / بدل سهرة */}
      {showOvertimeModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => !savingOvertime && setShowOvertimeModal(false)}>
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="bg-gradient-to-l from-indigo-600 to-purple-600 text-white px-6 py-4 flex items-center gap-3">
              <span className="text-3xl">🌃</span>
              <div>
                <h3 className="text-xl font-bold">تسجيل سهر / بدل سهرة</h3>
                <p className="text-indigo-200 text-xs">السهر يضيف يوم حضور + يوم بدل سهرة للموظف</p>
              </div>
            </div>
            <form onSubmit={handleSaveOvertime} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">الموظف *</label>
                <select value={overtimeEmpId} onChange={(e) => setOvertimeEmpId(e.target.value)} className="w-full border border-gray-300 rounded-lg px-4 py-3 bg-white" required>
                  <option value="">اختر الموظف...</option>
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>{emp.name} - {emp.jobTitle}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">تاريخ اليوم *</label>
                <input type="date" value={overtimeDate} onChange={(e) => setOvertimeDate(e.target.value)} className="w-full border border-gray-300 rounded-lg px-4 py-3" required />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">نوع التسجيل</label>
                <div className="grid grid-cols-2 gap-2">
                  <button type="button" onClick={() => setOvertimeType("present")}
                    className={`p-3 rounded-xl border-2 transition text-center ${overtimeType === "present" ? "border-violet-500 bg-violet-50" : "border-gray-200 hover:border-gray-300"}`}>
                    <p className="text-2xl mb-1">🌃</p>
                    <p className="font-bold text-sm">سهر</p>
                    <p className="text-xs text-gray-500">+ حضور + بدل سهرة</p>
                  </button>
                  <button type="button" onClick={() => setOvertimeType("vacation")}
                    className={`p-3 rounded-xl border-2 transition text-center ${overtimeType === "vacation" ? "border-indigo-500 bg-indigo-50" : "border-gray-200 hover:border-gray-300"}`}>
                    <p className="text-2xl mb-1">🌙</p>
                    <p className="font-bold text-sm">إجازة</p>
                    <p className="text-xs text-gray-500">اختر نوع اليوم</p>
                  </button>
                </div>
              </div>

              {overtimeType === "vacation" && (
                <div className="p-3 bg-indigo-50 border border-indigo-200 rounded-xl">
                  <label className="block text-sm font-medium text-indigo-800 mb-2">نوع الإجازة</label>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { v: "إجازة اعتيادية", e: "🏠", l: "اعتيادية", c: "bg-blue-100 text-blue-800 border-blue-300" },
                      { v: "إجازة مرضية", e: "🤒", l: "مرضي", c: "bg-red-100 text-red-800 border-red-300" },
                      { v: "إجازة رسمية", e: "🏛️", l: "رسمية", c: "bg-cyan-100 text-cyan-800 border-cyan-300" },
                      { v: "إجازة سنوية", e: "🎉", l: "سنوية", c: "bg-pink-100 text-pink-800 border-pink-300" },
                      { v: "بدل سهرة", e: "🌙", l: "بدل سهرة", c: "bg-indigo-100 text-indigo-800 border-indigo-300" },
                      { v: "عارضة إجازة", e: "🏖️", l: "عارضة إجازة", c: "bg-yellow-100 text-yellow-800 border-yellow-300" },
                    ].map((opt) => (
                      <button key={opt.v} type="button" onClick={() => setOvertimeVacType(opt.v)}
                        className={`p-2 rounded-lg border text-xs font-medium transition ${overtimeVacType === opt.v ? opt.c + " ring-2 ring-offset-1 ring-indigo-400" : "bg-white border-gray-200 hover:border-gray-300"}`}>
                        {opt.e} {opt.l}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className={`p-3 rounded-xl text-sm font-bold text-center ${overtimeType === "present" ? "bg-violet-50 text-violet-800 border border-violet-200" : "bg-indigo-50 text-indigo-800 border border-indigo-200"}`}>
                {overtimeType === "present"
                  ? "🌃 سيتم تسجيل سهر: يوم حضور + إضافة يوم بدل سهرة للموظف"
                  : `🌙 سيتم تسجيل "${overtimeVacType}" لهذا الموظف في التاريخ المحدد`
                }
              </div>

              <div className="flex gap-3 pt-2">
                <button type="submit" disabled={savingOvertime}
                  className="flex-1 bg-gradient-to-l from-indigo-600 to-purple-600 text-white py-3 rounded-xl font-bold hover:from-indigo-700 hover:to-purple-700 transition disabled:opacity-50">
                  {savingOvertime ? "جاري الحفظ..." : "💾 تسجيل"}
                </button>
                <button type="button" onClick={() => setShowOvertimeModal(false)} disabled={savingOvertime}
                  className="px-6 bg-gray-200 text-gray-700 py-3 rounded-xl font-medium hover:bg-gray-300 transition">
                  إلغاء
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <footer className="bg-white border-t mt-8 py-4">
        <div className="max-w-full mx-auto px-4 text-center text-sm text-gray-400">
          نظام إجازات قسم المساحة © {new Date().getFullYear()}
        </div>
      </footer>
    </div>
  );
}
