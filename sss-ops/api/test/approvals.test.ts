import { describe, expect, it, vi } from "vitest";
import request from "supertest";
import { token } from "./helpers.js";
vi.mock("../src/lib/db.js", async () => { const { mockPrisma } = await import("./helpers.js"); return { prisma: mockPrisma(), live: {} }; });
import { createApp } from "../src/app.js";
import { DEFAULT_STAGES, isOverdue } from "../src/domain/approvals.js";

describe("approvals", () => {
  const now = new Date(2026, 5, 10);
  it("flags overdue only when open and past due", () => {
    expect(isOverdue({ status: "SUBMITTED", dueDate: new Date(2026, 5, 9) }, now)).toBe(true);
    expect(isOverdue({ status: "APPROVED", dueDate: new Date(2026, 5, 1) }, now)).toBe(false);
    expect(isOverdue({ status: "SUBMITTED", dueDate: null }, now)).toBe(false);
  });
  it("includes Railway and PM Gati Shakti stages", () => {
    const a = DEFAULT_STAGES.map(([x]) => x).join();
    expect(a).toContain("PM Gati Shakti");
    expect(a).toContain("Railway");
  });
  it("validates input and lets engineers write", async () => {
    const app = createApp();
    expect((await request(app).post("/approvals").set("Authorization", token("ENGINEER")).send({ projectId: "p" })).status).toBe(400);
    expect((await request(app).post("/approvals").set("Authorization", token("ENGINEER")).send({ projectId: "p", authority: "Railway", stage: "ESP" })).status).toBe(201);
    expect((await request(app).post("/approvals").set("Authorization", token("ACCOUNTS")).send({ projectId: "p", authority: "Railway", stage: "ESP" })).status).toBe(403);
  });
});
