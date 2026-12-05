import { describe, expect, it, vi } from "vitest";
import request from "supertest";
import bcrypt from "bcryptjs";
import { token } from "./helpers.js";
const db = vi.hoisted(() => ({ prisma: null as any }));
vi.mock("../src/lib/db.js", async () => { const { mockPrisma } = await import("./helpers.js"); db.prisma = mockPrisma(); return { prisma: db.prisma, live: {} }; });
import { createApp } from "../src/app.js";

const body = { name: "Site Engineer", email: "Engineer.Two@Example.com", role: "ENGINEER", password: "longenough1" };

describe("user accounts", () => {
  it("only the director manages accounts", async () => {
    const app = createApp();
    for (const r of ["ENGINEER", "ACCOUNTS"] as const) {
      expect((await request(app).get("/users").set("Authorization", token(r))).status).toBe(403);
      expect((await request(app).post("/users").set("Authorization", token(r)).send(body)).status).toBe(403);
    }
    expect((await request(app).get("/users").set("Authorization", token("DIRECTOR"))).status).toBe(200);
  });

  it("creates with a hashed password and lower-cased email, never returns the hash", async () => {
    const res = await request(createApp()).post("/users").set("Authorization", token("DIRECTOR")).send(body);
    expect(res.status).toBe(201);
    const data = db.prisma.user.create.mock.calls.at(-1)[0].data;
    expect(data.email).toBe("engineer.two@example.com");
    expect(await bcrypt.compare("longenough1", data.passwordHash)).toBe(true);
    expect(db.prisma.user.create.mock.calls.at(-1)[0].select.passwordHash).toBeUndefined();
  });

  it("rejects short passwords and duplicate active emails, reactivates deactivated ones", async () => {
    const app = createApp();
    expect((await request(app).post("/users").set("Authorization", token("DIRECTOR")).send({ ...body, password: "short" })).status).toBe(400);
    db.prisma.user.findUnique.mockResolvedValueOnce({ id: "u1", deletedAt: null });
    expect((await request(app).post("/users").set("Authorization", token("DIRECTOR")).send(body)).status).toBe(409);
    db.prisma.user.findUnique.mockResolvedValueOnce({ id: "u1", deletedAt: new Date() });
    expect((await request(app).post("/users").set("Authorization", token("DIRECTOR")).send(body)).status).toBe(201);
    expect(db.prisma.user.update.mock.calls.at(-1)[0].data.deletedAt).toBeNull();
  });

  it("director cannot demote or deactivate themselves", async () => {
    const app = createApp();
    db.prisma.user.findFirst.mockResolvedValueOnce({ id: "u-DIRECTOR" });
    expect((await request(app).patch("/users/u-DIRECTOR").set("Authorization", token("DIRECTOR")).send({ role: "ENGINEER" })).status).toBe(400);
    expect((await request(app).delete("/users/u-DIRECTOR").set("Authorization", token("DIRECTOR"))).status).toBe(400);
  });

  it("deactivating signs the user out; password reset revokes sessions", async () => {
    const app = createApp();
    db.prisma.user.findFirst.mockResolvedValueOnce({ id: "u2" });
    expect((await request(app).delete("/users/u2").set("Authorization", token("DIRECTOR"))).status).toBe(204);
    expect(db.prisma.refreshToken.updateMany).toHaveBeenLastCalledWith(expect.objectContaining({ where: { userId: "u2", revokedAt: null } }));
    db.prisma.refreshToken.updateMany.mockClear();
    db.prisma.user.findFirst.mockResolvedValueOnce({ id: "u2" });
    expect((await request(app).patch("/users/u2").set("Authorization", token("DIRECTOR")).send({ password: "newpassword9" })).status).toBe(200);
    expect(db.prisma.refreshToken.updateMany).toHaveBeenCalled();
  });

  it("anyone changes their own password only with the current one", async () => {
    const app = createApp();
    const passwordHash = await bcrypt.hash("oldpassword1", 4);
    db.prisma.user.findFirst.mockResolvedValueOnce({ id: "u-ENGINEER", passwordHash });
    expect((await request(app).post("/me/password").set("Authorization", token("ENGINEER")).send({ current: "wrong", next: "newpassword9" })).status).toBe(400);
    db.prisma.user.findFirst.mockResolvedValueOnce({ id: "u-ENGINEER", passwordHash });
    expect((await request(app).post("/me/password").set("Authorization", token("ENGINEER")).send({ current: "oldpassword1", next: "newpassword9" })).status).toBe(204);
  });
});
