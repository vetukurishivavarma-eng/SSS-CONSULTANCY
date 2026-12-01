import { describe, expect, it, vi } from "vitest";
import request from "supertest";
import { mockPrisma, token } from "./helpers.js";
const db = vi.hoisted(() => ({ prisma: null as any }));
vi.mock("../src/lib/db.js", async () => { const { mockPrisma } = await import("./helpers.js"); db.prisma = mockPrisma(); return { prisma: db.prisma, live: {} }; });
import { createApp } from "../src/app.js";
import { canTransition, defaultValidUntil, expiryState } from "../src/domain/quotation.js";
void mockPrisma;

describe("quotations", () => {
  it("defaults validity to 60 days and flags expiry", () => {
    const d = new Date(2026, 0, 1);
    expect(defaultValidUntil(d).toDateString()).toBe(new Date(2026, 2, 2).toDateString());
    expect(expiryState(new Date(2026, 0, 5), "QUOTED", d)).toBe("expiring");
    expect(expiryState(new Date(2025, 11, 30), "NEGOTIATING", d)).toBe("expired");
    expect(expiryState(new Date(2025, 11, 30), "LOST", d)).toBe("closed");
  });
  it("enforces status flow", () => {
    expect(canTransition("QUOTED", "NEGOTIATING")).toBe(true);
    expect(canTransition("LOST", "AWARDED")).toBe(false);
    expect(canTransition("AWARDED", "QUOTED")).toBe(false);
  });
  it("creates with computed validUntil and audits; blocks non-directors", async () => {
    const app = createApp();
    const res = await request(app).post("/quotations").set("Authorization", token("DIRECTOR")).send({ refNo: "Q1", client: "C", scope: "S", value: 1000 });
    expect(res.status).toBe(201);
    expect(new Date(res.body.validUntil).getTime() - new Date(res.body.issuedOn).getTime()).toBe(60 * 86_400_000);
    expect(db.prisma.auditLog.create).toHaveBeenCalled();
    expect((await request(app).post("/quotations").set("Authorization", token("ENGINEER")).send({})).status).toBe(403);
    expect((await request(app).post("/quotations").set("Authorization", token("DIRECTOR")).send({ refNo: "Q" })).status).toBe(400);
  });
  it("award creates project with milestones and approval stages", async () => {
    db.prisma.quotation.findFirst.mockResolvedValueOnce({ id: "q1", status: "NEGOTIATING", value: 1000000, gstRate: 18, client: "C" });
    const res = await request(createApp()).post("/quotations/q1/award").set("Authorization", token("DIRECTOR")).send({ code: "P1", name: "N" });
    expect(res.status).toBe(201);
    const data = db.prisma.project.create.mock.calls.at(-1)[0].data;
    expect(data.milestones.create).toHaveLength(7);
    expect(data.approvals.create.length).toBeGreaterThan(5);
  });
});
