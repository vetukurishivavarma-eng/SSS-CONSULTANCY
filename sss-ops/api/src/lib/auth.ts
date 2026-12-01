import jwt from "jsonwebtoken";
import type { NextFunction, Request, Response } from "express";
import type { Role } from "@prisma/client";
import { env } from "./env.js";
import { HttpError } from "./http.js";

export type AuthUser = { id: string; role: Role; name: string };
declare global { namespace Express { interface Request { user?: AuthUser } } }

export const ACCESS_TTL = "15m";
export const REFRESH_DAYS = 30;
export const signAccess = (u: AuthUser) => jwt.sign(u, env.JWT_SECRET, { expiresIn: ACCESS_TTL });

export function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const h = req.headers.authorization;
  if (!h?.startsWith("Bearer ")) return next(new HttpError(401, "Unauthorized"));
  try {
    const p = jwt.verify(h.slice(7), env.JWT_SECRET) as AuthUser;
    req.user = { id: p.id, role: p.role, name: p.name };
    next();
  } catch { next(new HttpError(401, "Unauthorized")); }
}

export const allow = (...roles: Role[]) => (req: Request, _res: Response, next: NextFunction) =>
  req.user && (req.user.role === "DIRECTOR" || roles.includes(req.user.role)) ? next() : next(new HttpError(403, "Forbidden"));
