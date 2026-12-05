import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "../lib/db.js";
import { allow } from "../lib/auth.js";
import { ah, HttpError, notFound, page, pageQuery, paginate } from "../lib/http.js";
import { audit } from "../lib/audit.js";

// Director-only staff accounts. Role changes apply at the user's next token refresh (<= 15 min);
// deactivating revokes their refresh tokens so they are signed out within 15 minutes.
const r = Router();
const pick = { id: true, name: true, email: true, role: true, createdAt: true } as const;
const role = z.enum(["DIRECTOR", "ENGINEER", "ACCOUNTS"]);
const password = z.string().min(8, "At least 8 characters");
const createBody = z.object({ name: z.string().trim().min(1), email: z.string().trim().toLowerCase().email(), role, password });
const patchBody = z.object({ name: z.string().trim().min(1).optional(), email: z.string().trim().toLowerCase().email().optional(), role: role.optional(), password: password.optional() });

r.get("/", allow(), ah(async (req, res) => {
  const q = pageQuery.parse(req.query);
  const where = { deletedAt: null, ...(q.q ? { OR: [{ name: { contains: q.q, mode: "insensitive" as const } }, { email: { contains: q.q, mode: "insensitive" as const } }] } : {}) };
  const [items, total] = await Promise.all([prisma.user.findMany({ where, select: pick, orderBy: [{ role: "asc" }, { name: "asc" }], ...paginate(q) }), prisma.user.count({ where })]);
  res.json(page(items, total, q));
}));

r.get("/:id", allow(), ah(async (req, res) => {
  const u = await prisma.user.findFirst({ where: { id: String(req.params.id), deletedAt: null }, select: pick });
  if (!u) throw notFound();
  res.json(u);
}));

r.post("/", allow(), ah(async (req, res) => {
  const b = createBody.parse(req.body);
  const data = { name: b.name, email: b.email, role: b.role, passwordHash: await bcrypt.hash(b.password, 12) };
  const existing = await prisma.user.findUnique({ where: { email: b.email } });
  if (existing && !existing.deletedAt) throw new HttpError(409, "This email already has an account", { fieldErrors: { email: ["Already in use"] } });
  // A deactivated account with the same email is brought back instead of failing on the unique email.
  const u = existing
    ? await prisma.user.update({ where: { id: existing.id }, data: { ...data, deletedAt: null }, select: pick })
    : await prisma.user.create({ data, select: pick });
  await audit(prisma, req.user!.id, "User", u.id, existing ? "reactivate" : "create", undefined, u);
  res.status(201).json(u);
}));

r.patch("/:id", allow(), ah(async (req, res) => {
  const id = String(req.params.id);
  const b = patchBody.parse(req.body);
  const before = await prisma.user.findFirst({ where: { id, deletedAt: null }, select: pick });
  if (!before) throw notFound();
  if (id === req.user!.id && b.role && b.role !== "DIRECTOR") throw new HttpError(400, "You cannot remove your own Director role");
  const { password: pw, ...rest } = b;
  const u = await prisma.user.update({ where: { id }, data: { ...rest, ...(pw ? { passwordHash: await bcrypt.hash(pw, 12) } : {}) }, select: pick });
  if (pw) await prisma.refreshToken.updateMany({ where: { userId: id, revokedAt: null }, data: { revokedAt: new Date() } });
  await audit(prisma, req.user!.id, "User", id, pw ? "update+password" : "update", before, u);
  res.json(u);
}));

r.delete("/:id", allow(), ah(async (req, res) => {
  const id = String(req.params.id);
  if (id === req.user!.id) throw new HttpError(400, "You cannot deactivate your own account");
  const before = await prisma.user.findFirst({ where: { id, deletedAt: null }, select: pick });
  if (!before) throw notFound();
  await prisma.$transaction(async (tx) => {
    await tx.user.update({ where: { id }, data: { deletedAt: new Date() } });
    await tx.refreshToken.updateMany({ where: { userId: id, revokedAt: null }, data: { revokedAt: new Date() } });
    await audit(tx, req.user!.id, "User", id, "deactivate", before);
  });
  res.status(204).end();
}));

export default r;

/** Any signed-in user changes their own password (needs the current one). */
export const changePassword = Router().post("/me/password", ah(async (req, res) => {
  const b = z.object({ current: z.string().min(1), next: password }).parse(req.body);
  const u = await prisma.user.findFirst({ where: { id: req.user!.id, deletedAt: null } });
  if (!u || !(await bcrypt.compare(b.current, u.passwordHash))) throw new HttpError(400, "Current password is wrong", { fieldErrors: { current: ["Wrong password"] } });
  await prisma.user.update({ where: { id: u.id }, data: { passwordHash: await bcrypt.hash(b.next, 12) } });
  await audit(prisma, u.id, "User", u.id, "change-password");
  res.status(204).end();
}));
