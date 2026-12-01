import { gstOf, num, r2 } from "./money.js";
export const DEFAULT_MILESTONES: [string, number][] = [
  ["Advance", 10], ["Approvals", 10], ["Supply", 30], ["Track", 20], ["OHE", 10], ["Signalling", 10], ["Commissioning", 10],
];
export function buildMilestones(value: number, gstRate = 18, plan: [string, number][] = DEFAULT_MILESTONES) {
  const sum = r2(plan.reduce((s, [, p]) => s + p, 0));
  if (sum !== 100) throw new Error(`Milestone percentages must total 100 (got ${sum})`);
  let allocated = 0;
  return plan.map(([name, percent], i) => {
    const amount = i === plan.length - 1 ? r2(value - allocated) : r2((value * percent) / 100);
    allocated = r2(allocated + amount);
    return { seq: i + 1, name, percent, amount, gst: gstOf(amount, gstRate) };
  });
}
type M = { amount: unknown; gst: unknown; invoiced: unknown; received: unknown };
export function billingSummary(ms: M[]) {
  const t = ms.reduce((a, m) => ({
    value: a.value + num(m.amount), gst: a.gst + num(m.gst), invoiced: a.invoiced + num(m.invoiced), received: a.received + num(m.received),
  }), { value: 0, gst: 0, invoiced: 0, received: 0 });
  const contract = r2(t.value + t.gst);
  return { value: r2(t.value), gst: r2(t.gst), contract, invoiced: r2(t.invoiced), received: r2(t.received),
    receivable: r2(t.invoiced - t.received), unbilled: r2(contract - t.invoiced) };
}
export const invoiceNumber = (seq: number, d = new Date()) => {
  const fy = d.getMonth() >= 3 ? d.getFullYear() : d.getFullYear() - 1;
  return `SSS/${fy}-${String((fy + 1) % 100).padStart(2, "0")}/${String(seq).padStart(4, "0")}`;
};
