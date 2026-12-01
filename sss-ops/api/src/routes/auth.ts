import { Router } from "express";
import bcrypt from "bcryptjs";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import { prisma } from "../lib/db.js";
import { REFRESH_DAYS, requireAuth, signAccess } from "../lib/auth.js";
import { ah, HttpError } from "../lib/http.js";
import { randomToken, sha256 } from "../lib/crypto.js";
import { audit } from "../lib/audit.js";

const r = Router();
const limiter = rateLimit({ windowMs: 15 * 60_000, limit: 20, standardHeaders: true, legacyHeaders: false });

async function issue(user: { id: string; role: any; name: string }) {
  const refresh = randomToken();
  await prisma.refreshToken.create({ data: { userId: user.id, tokenHash: sha256(refresh), expiresAt: new Date(Date.now() + REFRESH_DAYS * 86_400_000) } });
  return { accessToken: signAccess({ id: user.id, role: user.role, name: user.name }), refreshToken: refresh, user: { id: user.id, name: user.name, role: user.role } };
}

r.post("/login", limiter, ah(async (req, res) => {
  const { email, password } = z.object({ email: z.string().email(), password: z.string().min(1) }).parse(req.body);
  const user = await prisma.user.findFirst({ where: { email: email.toLowerCase(), deletedAt: null } });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) throw new HttpError(401, "Invalid email or password");
  await audit(prisma, user.id, "User", user.id, "login");
  res.json(await issue(user));
}));

r.post("/refresh", limiter, ah(async (req, res) => {
  const { refreshToken } = z.object({ refreshToken: z.string().min(10) }).parse(req.body);
  const row = await prisma.refreshToken.findUnique({ where: { tokenHash: sha256(refreshToken) }, include: { user: true } });
  if (!row || row.revokedAt || row.expiresAt < new Date() || row.user.deletedAt) throw new HttpError(401, "Invalid refresh token");
  await prisma.refreshToken.update({ where: { id: row.id }, data: { revokedAt: new Date() } });
  res.json(await issue(row.user));
}));

r.post("/logout", ah(async (req, res) => {
  const { refreshToken } = z.object({ refreshToken: z.string() }).parse(req.body);
  await prisma.refreshToken.updateMany({ where: { tokenHash: sha256(refreshToken), revokedAt: null }, data: { revokedAt: new Date() } });
  res.status(204).end();
}));

r.get("/me", requireAuth, (req, res) => { res.json(req.user); });

r.post("/push-token", requireAuth, ah(async (req, res) => {
  const { token } = z.object({ token: z.string().min(10) }).parse(req.body);
  await prisma.pushToken.upsert({ where: { token }, create: { token, userId: req.user!.id }, update: { userId: req.user!.id } });
  res.status(204).end();
}));
export default r;
