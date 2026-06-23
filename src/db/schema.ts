import { boolean, date, integer, pgTable, serial, text, timestamp, uniqueIndex, varchar } from "drizzle-orm/pg-core";

export const employees = pgTable("employees", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  jobTitle: varchar("job_title", { length: 255 }),
  phone: varchar("phone", { length: 50 }),
  workCycle: integer("work_cycle").notNull().default(12),
  cycleType: varchar("cycle_type", { length: 20 }).notNull().default("fixed"),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const vacations = pgTable("vacations", {
  id: serial("id").primaryKey(),
  employeeId: integer("employee_id").notNull(),
  workDays: integer("work_days").notNull(),
  vacationDays: integer("vacation_days").notNull(),
  startDate: date("start_date", { mode: "string" }).notNull(),
  endDate: date("end_date", { mode: "string" }).notNull(),
  vacationStartDate: date("vacation_start_date", { mode: "string" }),
  vacationEndDate: date("vacation_end_date", { mode: "string" }),
  status: varchar("status", { length: 50 }).notNull().default("مجدولة"),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const attendance = pgTable(
  "attendance",
  {
    id: serial("id").primaryKey(),
    employeeId: integer("employee_id").notNull(),
    date: date("date", { mode: "string" }).notNull(),
    status: varchar("status", { length: 50 }).notNull(),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  },
  (table) => ({
    employeeDateUnique: uniqueIndex("attendance_employee_date_unique").on(table.employeeId, table.date),
  }),
);

export type Employee = typeof employees.$inferSelect;
export type Vacation = typeof vacations.$inferSelect;
export type Attendance = typeof attendance.$inferSelect;
