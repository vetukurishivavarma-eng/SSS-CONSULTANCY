import { addDays, daysBetween } from "./money.js";
export const DEFAULT_VALIDITY_DAYS = 60;
export type QStatus = "QUOTED" | "NEGOTIATING" | "AWARDED" | "LOST";
const next: Record<QStatus, QStatus[]> = {
  QUOTED: ["NEGOTIATING", "AWARDED", "LOST"],
  NEGOTIATING: ["AWARDED", "LOST"],
  AWARDED: [],
  LOST: [],
};
export const canTransition = (from: QStatus, to: QStatus) => from === to || next[from].includes(to);
export const defaultValidUntil = (issuedOn: Date, days = DEFAULT_VALIDITY_DAYS) => addDays(issuedOn, days);
export function expiryState(validUntil: Date, status: QStatus, now = new Date(), warnDays = 7) {
  if (status === "AWARDED" || status === "LOST") return "closed" as const;
  const d = daysBetween(now, validUntil);
  return d < 0 ? ("expired" as const) : d <= warnDays ? ("expiring" as const) : ("valid" as const);
}
