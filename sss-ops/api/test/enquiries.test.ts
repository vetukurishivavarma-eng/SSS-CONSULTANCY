import { describe, expect, it, vi } from "vitest";
import request from "supertest";
import { token } from "./helpers.js";
const db = vi.hoisted(() => ({ prisma: null as any }));
vi.mock("../src/lib/db.js", async () => { const { mockPrisma } = await import("./helpers.js"); db.prisma = mockPrisma(); return { prisma: db.prisma, live: {} }; });
import { createApp } from "../src/app.js";

describe("website enquiries", () => {
  it("director and accounts only", async () => {
    const app = createApp();
    expect((await request(app).get("/enquiries").set("Authorization", token("ENGINEER"))).status).toBe(403);
    db.prisma.$queryRawUnsafe.mockResolvedValueOnce([{ id: 1, name: "Client" }]).mockResolvedValueOnce([{ n: 1 }]);
    const res = await request(app).get("/enquiries?q=siding").set("Authorization", token("ACCOUNTS"));
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ total: 1, items: [{ id: 1 }] });
    const [sql, archived, like] = db.prisma.$queryRawUnsafe.mock.calls.at(-2);
    expect(sql).toContain("public.enquiries");
    expect([archived, like]).toEqual([false, "%siding%"]); // search text goes in as a parameter, never into the SQL
  });
  it("opening marks read; unknown id is 404; archive is audited", async () => {
    const app = createApp();
    db.prisma.$queryRawUnsafe.mockResolvedValueOnce([]);
    expect((await request(app).get("/enquiries/99").set("Authorization", token("DIRECTOR"))).status).toBe(404);
    db.prisma.$queryRawUnsafe.mockResolvedValueOnce([{ id: 2, read: true }]);
    expect((await request(app).get("/enquiries/2").set("Authorization", token("DIRECTOR"))).body.read).toBe(true);
    expect(db.prisma.$queryRawUnsafe.mock.calls.at(-1)[0]).toMatch(/UPDATE public.enquiries SET read = true/);
    db.prisma.$queryRawUnsafe.mockResolvedValueOnce([{ id: 2, archived: true }]);
    expect((await request(app).post("/enquiries/2/archive").set("Authorization", token("DIRECTOR")).send({})).status).toBe(200);
    expect(db.prisma.auditLog.create).toHaveBeenCalled();
    expect((await request(app).get("/enquiries/abc").set("Authorization", token("DIRECTOR"))).status).toBe(400);
  });
});
