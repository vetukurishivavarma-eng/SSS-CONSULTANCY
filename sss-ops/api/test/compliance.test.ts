import { describe, expect, it } from "vitest";
import { nextDue, reminderDue, standardCalendar } from "../src/domain/compliance.js";

describe("compliance", () => {
  const now = new Date(2026, 5, 10);
  it("reminds 7, 3 and 1 days before", () => {
    for (const d of [7, 3, 1]) expect(reminderDue({ dueDate: new Date(2026, 5, 10 + d) }, now)).toBe(true);
    for (const d of [0, 2, 5, 8]) expect(reminderDue({ dueDate: new Date(2026, 5, 10 + d) }, now)).toBe(false);
    expect(reminderDue({ dueDate: new Date(2026, 5, 17), doneOn: now }, now)).toBe(false);
  });
  it("rolls recurring items forward", () => {
    expect(nextDue(new Date(2026, 0, 31), "MONTHLY")?.toDateString()).toBe(new Date(2026, 1, 28).toDateString());
    expect(nextDue(new Date(2026, 0, 20), "QUARTERLY")?.getMonth()).toBe(3);
    expect(nextDue(new Date(2026, 0, 20), "NONE")).toBeNull();
  });
  it("standard calendar has GSTR-1, GSTR-3B, TDS, ROC", () => {
    const t = standardCalendar(now).map((c) => c.type);
    expect(t).toEqual(expect.arrayContaining(["GSTR1", "GSTR3B", "TDS", "ROC"]));
  });
});
