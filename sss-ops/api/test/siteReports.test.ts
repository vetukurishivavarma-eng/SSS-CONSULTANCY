import { describe, expect, it, vi } from "vitest";
import request from "supertest";
import { token } from "./helpers.js";
const db = vi.hoisted(() => ({ prisma: null as any }));
vi.mock("../src/lib/db.js", async () => { const { mockPrisma } = await import("./helpers.js"); db.prisma = mockPrisma(); return { prisma: db.prisma, live: {} }; });
import { createApp } from "../src/app.js";

const body = { clientId: "abcdef123456", projectId: "p", date: "2026-12-01", work: [{ item: "Track laying", qty: 120, unit: "m" }], manpower: 14,
  lat: 17.68, lng: 83.21, photos: [{ fileKey: "site/x.jpg", lat: 17.68, lng: 83.21 }] };

describe("site reports (offline sync)", () => {
  it("creates once and is idempotent by clientId", async () => {
    const app = createApp();
    const a = await request(app).post("/site-reports/sync").set("Authorization", token("ENGINEER")).send(body);
    expect(a.status).toBe(201);
    expect(db.prisma.siteReport.create.mock.calls[0][0].data.photos.create[0].lat).toBe(17.68);
    db.prisma.siteReport.findUnique.mockResolvedValueOnce({ id: "r1", clientId: body.clientId });
    const b = await request(app).post("/site-reports/sync").set("Authorization", token("ENGINEER")).send(body);
    expect(b.status).toBe(200);
    expect(db.prisma.siteReport.create).toHaveBeenCalledTimes(1);
  });
  it("validates coordinates and manpower", async () => {
    const res = await request(createApp()).post("/site-reports/sync").set("Authorization", token("ENGINEER")).send({ ...body, lat: 200, manpower: -1 });
    expect(res.status).toBe(400);
  });
});
