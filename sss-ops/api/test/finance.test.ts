import { describe, expect, it, vi } from "vitest";
import request from "supertest";
import { token } from "./helpers.js";
const db = vi.hoisted(() => ({ prisma: null as any }));
vi.mock("../src/lib/db.js", async () => { const { mockPrisma } = await import("./helpers.js"); db.prisma = mockPrisma(); return { prisma: db.prisma, live: {} }; });
import { createApp } from "../src/app.js";
import { ledgerView } from "../src/domain/ledger.js";
import { expenseSchema } from "../src/routes/finance.js";

describe("expenses & ledger", () => {
  it("blocks promoter payments without a tag", () => {
    const r = expenseSchema.safeParse({ date: "2026-12-01", amount: 100, category: "Travel", party: "PROMOTER", promoterId: "p" });
    expect(r.success).toBe(false);
    expect(expenseSchema.safeParse({ date: "2026-12-01", amount: 100, category: "Travel", party: "PROMOTER", promoterId: "p", promoterTag: "REIMBURSEMENT" }).success).toBe(true);
  });
  it("rejects promoter ledger entry without tag via API", async () => {
    const res = await request(createApp()).post("/ledger").set("Authorization", token("ACCOUNTS"))
      .send({ date: "2026-12-01", direction: "OUT", amount: 5000, category: "Pay", party: "PROMOTER", promoterId: "p" });
    expect(res.status).toBe(400);
  });
  it("only Director approves, and approval posts to ledger", async () => {
    const app = createApp();
    db.prisma.expense.findFirst.mockResolvedValue({ id: "e1", status: "PENDING", amount: 500, party: "COMPANY", date: new Date(), category: "Fuel" });
    expect((await request(app).post("/expenses/e1/approve").set("Authorization", token("ACCOUNTS"))).status).toBe(403);
    expect((await request(app).post("/expenses/e1/approve").set("Authorization", token("DIRECTOR"))).status).toBe(200);
    expect(db.prisma.ledgerEntry.create.mock.calls[0][0].data).toMatchObject({ direction: "OUT", expenseId: "e1" });
  });
  it("separates company and promoter views", () => {
    const v = ledgerView([
      { direction: "IN", amount: 1000, party: "COMPANY" }, { direction: "OUT", amount: 300, party: "COMPANY" },
      { direction: "IN", amount: 500, party: "PROMOTER", promoterTag: "LOAN" }, { direction: "OUT", amount: 200, party: "PROMOTER", promoterTag: "LOAN" },
      { direction: "OUT", amount: 50, party: "PROMOTER", promoterTag: "SALARY" },
    ]);
    expect(v.company).toEqual({ in: 1000, out: 300, net: 700 });
    expect(v.promoter).toMatchObject({ loanOutstanding: 300, salaryPaid: 50 });
  });
});
