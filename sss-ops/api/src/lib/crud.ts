import { Router } from "express";
import type { Role } from "@prisma/client";
import { z } from "zod";
import { prisma } from "./db.js";
import { allow } from "./auth.js";
import { audit } from "./audit.js";
import { ah, notFound, page, pageQuery, paginate } from "./http.js";

type Opts = {
  model: string;
  create: z.ZodTypeAny;
  update?: z.ZodTypeAny;
  read: Role[];
  write: Role[];
  search?: string[];
  filters?: string[];
  include?: object;
  orderBy?: object;
  before?: (data: any, existing?: any) => Promise<any> | any;
  out?: (row: any) => any;
};

export function crud(o: Opts) {
  const r = Router();
  const m = () => (prisma as any)[o.model];
  const out = (row: any) => (o.out ? o.out(row) : row);
  const update = o.update ?? (o.create as any).partial?.() ?? o.create;

  r.get("/", allow(...o.read), ah(async (req, res) => {
    const q = pageQuery.parse(req.query);
    const where: any = { deletedAt: null };
    for (const f of o.filters ?? []) if (typeof req.query[f] === "string") where[f] = req.query[f];
    if (q.q && o.search) where.OR = o.search.map((f) => ({ [f]: { contains: q.q, mode: "insensitive" } }));
    const [items, total] = await Promise.all([
      m().findMany({ where, include: o.include, orderBy: o.orderBy ?? { createdAt: "desc" }, ...paginate(q) }),
      m().count({ where }),
    ]);
    res.json(page(items.map(out), total, q));
  }));

  r.get("/:id", allow(...o.read), ah(async (req, res) => {
    const row = await m().findFirst({ where: { id: req.params.id, deletedAt: null }, include: o.include });
    if (!row) throw notFound();
    res.json(out(row));
  }));

  r.post("/", allow(...o.write), ah(async (req, res) => {
    let data = o.create.parse(req.body);
    if (o.before) data = await o.before(data);
    const row = await prisma.$transaction(async (tx: any) => {
      const created = await tx[o.model].create({ data });
      await audit(tx, req.user?.id, o.model, created.id, "create", null, created);
      return created;
    });
    res.status(201).json(out(row));
  }));

  r.patch("/:id", allow(...o.write), ah(async (req, res) => {
    const existing = await m().findFirst({ where: { id: req.params.id, deletedAt: null } });
    if (!existing) throw notFound();
    let data = update.parse(req.body);
    if (o.before) data = await o.before(data, existing);
    const row = await prisma.$transaction(async (tx: any) => {
      const updated = await tx[o.model].update({ where: { id: existing.id }, data });
      await audit(tx, req.user?.id, o.model, existing.id, "update", existing, updated);
      return updated;
    });
    res.json(out(row));
  }));

  r.delete("/:id", allow(...o.write), ah(async (req, res) => {
    const existing = await m().findFirst({ where: { id: req.params.id, deletedAt: null } });
    if (!existing) throw notFound();
    await prisma.$transaction(async (tx: any) => {
      await tx[o.model].update({ where: { id: existing.id }, data: { deletedAt: new Date() } });
      await audit(tx, req.user?.id, o.model, existing.id, "delete", existing, null);
    });
    res.status(204).end();
  }));

  return r;
}
