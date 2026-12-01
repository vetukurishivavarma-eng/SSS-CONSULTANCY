import { describe, expect, it } from "vitest";
import { billingSummary, buildMilestones, invoiceNumber } from "../src/domain/billing.js";
import { withGst } from "../src/domain/money.js";

describe("projects & billing", () => {
  it("splits value 10/10/30/20/10/10/10 with GST", () => {
    const m = buildMilestones(1_000_000);
    expect(m.map((x) => x.percent)).toEqual([10, 10, 30, 20, 10, 10, 10]);
    expect(m.map((x) => x.name)).toEqual(["Advance", "Approvals", "Supply", "Track", "OHE", "Signalling", "Commissioning"]);
    expect(m[2].amount).toBe(300_000);
    expect(m[2].gst).toBe(54_000);
  });
  it("absorbs rounding in last milestone", () => {
    const m = buildMilestones(100_000.01, 18, [["A", 33.33], ["B", 33.33], ["C", 33.34]]);
    expect(m.reduce((s, x) => s + x.amount, 0)).toBeCloseTo(100_000.01, 2);
  });
  it("rejects plans not totalling 100", () => expect(() => buildMilestones(1, 18, [["A", 50]])).toThrow());
  it("tracks invoiced, received, pending", () => {
    const s = billingSummary([{ amount: 100, gst: 18, invoiced: 118, received: 50 }, { amount: 200, gst: 36, invoiced: 0, received: 0 }]);
    expect(s).toMatchObject({ contract: 354, invoiced: 118, received: 50, receivable: 68, unbilled: 236 });
  });
  it("numbers invoices by Indian FY", () => {
    expect(invoiceNumber(7, new Date(2026, 1, 1))).toBe("SSS/2025-26/0007");
    expect(invoiceNumber(1, new Date(2026, 3, 1))).toBe("SSS/2026-27/0001");
    expect(withGst(1000)).toEqual({ amount: 1000, gst: 180, total: 1180 });
  });
});
