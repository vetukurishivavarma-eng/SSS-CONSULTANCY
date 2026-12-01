import { daysBetween } from "./money.js";
export const REMINDER_DAYS = [7, 3, 1];
type C = { dueDate: Date; doneOn?: Date | null; recurrence?: string };
export const reminderDue = (c: C, now = new Date()) => !c.doneOn && REMINDER_DAYS.includes(daysBetween(now, c.dueDate));
export const isOverdueCompliance = (c: C, now = new Date()) => !c.doneOn && daysBetween(now, c.dueDate) < 0;
export function nextDue(d: Date, recurrence: string) {
  const n = new Date(d);
  const months = recurrence === "MONTHLY" ? 1 : recurrence === "QUARTERLY" ? 3 : recurrence === "YEARLY" ? 12 : 0;
  if (!months) return null;
  const day = n.getDate();
  n.setDate(1); n.setMonth(n.getMonth() + months);
  n.setDate(Math.min(day, new Date(n.getFullYear(), n.getMonth() + 1, 0).getDate()));
  return n;
}
export function standardCalendar(from: Date) {
  const y = from.getFullYear(), m = from.getMonth();
  const at = (mo: number, day: number) => new Date(y, mo, day);
  const nx = (mo: number, day: number) => (at(mo, day) < from ? at(mo + 1, day) : at(mo, day));
  return [
    { type: "GSTR1", title: "GSTR-1 (monthly)", dueDate: nx(m, 11), recurrence: "MONTHLY" },
    { type: "GSTR3B", title: "GSTR-3B (monthly)", dueDate: nx(m, 20), recurrence: "MONTHLY" },
    { type: "TDS", title: "TDS deposit (challan 281)", dueDate: nx(m, 7), recurrence: "MONTHLY" },
    { type: "ROC", title: "ROC AOC-4 (financial statements)", dueDate: new Date(y, 9, 29), recurrence: "YEARLY" },
    { type: "ROC", title: "ROC MGT-7A (annual return)", dueDate: new Date(y, 10, 29), recurrence: "YEARLY" },
  ];
}
