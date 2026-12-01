import { daysBetween } from "./money.js";
export const DEFAULT_STAGES: [string, string][] = [
  ["PM Gati Shakti", "GCT application"],
  ["PM Gati Shakti", "In-principle approval"],
  ["Railway (Division)", "Feasibility / site inspection"],
  ["Railway (Division)", "Engineering scale plan (ESP)"],
  ["Railway (Zone)", "Detailed estimate sanction"],
  ["Railway (Zone)", "General arrangement drawing (GAD)"],
  ["Railway (Zone)", "Signalling interlocking plan (SIP)"],
  ["Railway (Zone)", "OHE layout approval"],
  ["CRS", "Commissioning sanction"],
];
type A = { status: string; dueDate?: Date | null };
export const isOverdue = (a: A, now = new Date()) =>
  !!a.dueDate && !["APPROVED", "REJECTED"].includes(a.status) && daysBetween(now, a.dueDate) < 0;
