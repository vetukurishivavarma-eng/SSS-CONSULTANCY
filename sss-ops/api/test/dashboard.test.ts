import { describe, expect, it, vi } from "vitest";
import request from "supertest";
import { token } from "./helpers.js";
const db = vi.hoisted(() => ({ prisma: null as any }));
vi.mock("../src/lib/db.js", async () => { const { mockPrisma } = await import("./helpers.js"); db.prisma = mockPrisma(); return { prisma: db.prisma, live: {} }; });
import { createApp } from "../src/app.js";

describe("dashboard, auth, health", () => {
  it("aggregates pipeline and receivables", async () => {
    db.prisma.quotation.findMany.mockResolvedValueOnce([{ value: 100 }, { value: 250.5 }]);
    db.prisma.milestone.findMany.mockResolvedValueOnce([{ amount: 100, gst: 18, invoiced: 118, received: 18 }]);
    const res = await request(createApp()).get("/dashboard").set("Authorization", token("DIRECTOR"));
    expect(res.body.pipeline).toEqual({ value: 350.5, count: 2 });
    expect(res.body.receivables.receivable).toBe(100);
  });
  it("hides money from engineers", async () => {
    const res = await request(createApp()).get("/dashboard").set("Authorization", token("ENGINEER"));
    expect(res.body.pipeline).toBeNull();
  });
  it("requires auth and serves health", async () => {
    const app = createApp();
    expect((await request(app).get("/dashboard")).status).toBe(401);
    expect((await request(app).get("/dashboard").set("Authorization", "Bearer bad")).status).toBe(401);
    expect((await request(app).get("/health")).body).toEqual({ ok: true, db: true });
    expect((await request(app).post("/auth/login").send({ email: "a@b.co", password: "x" })).status).toBe(401);
  });
});
