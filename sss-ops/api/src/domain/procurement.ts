import { num, r2 } from "./money.js";
type Item = { qtyOrdered: unknown; qtyDelivered: unknown; rate: unknown };
export function poSummary(items: Item[], advancePaid: unknown) {
  const ordered = r2(items.reduce((s, i) => s + num(i.qtyOrdered) * num(i.rate), 0));
  const delivered = r2(items.reduce((s, i) => s + num(i.qtyDelivered) * num(i.rate), 0));
  const advance = r2(num(advancePaid));
  const fully = items.length > 0 && items.every((i) => num(i.qtyDelivered) >= num(i.qtyOrdered));
  const any = items.some((i) => num(i.qtyDelivered) > 0);
  return { ordered, delivered, advance, advanceUnadjusted: r2(Math.max(0, advance - delivered)),
    deliveryPct: ordered ? r2((delivered / ordered) * 100) : 0, deliveryStatus: fully ? "DELIVERED" : any ? "PARTIAL" : "PENDING" };
}
