import { z } from "zod";
import { crud } from "../lib/crud.js";
import { prisma } from "../lib/db.js";
import { allow } from "../lib/auth.js";
import { audit } from "../lib/audit.js";
import { ah, HttpError, isoDate, money, notFound } from "../lib/http.js";
import { canTransition, defaultValidUntil, expiryState, type QStatus } from "../domain/quotation.js";
import { buildMilestones } from "../domain/billing.js";
import { DEFAULT_STAGES } from "../domain/approvals.js";

export const quotationSchema = z.object({
  refNo: z.string().trim().min(1).max(40),
  client: z.string().trim().min(1).max(200),
  scope: z.string().trim().min(1).max(4000),
  value: money,
  gstRate: z.coerce.number().min(0).max(28).default(18),
  issuedOn: isoDate.optional(),
  validUntil: isoDate.optional(),
  status: z.enum(["QUOTED", "NEGOTIATING", "AWARDED", "LOST"]).optional(),
  notes: z.string().max(4000).optional().nullable(),
});

const out = (q: any) => ({ ...q, expiry: expiryState(new Date(q.validUntil), q.status) });

const r = crud({
  model: "quotation", create: quotationSchema, update: quotationSchema.partial(),
  read: ["ACCOUNTS"], write: [], search: ["refNo", "client", "scope"], filters: ["status"], out,
  before: (d, existing) => {
    if (existing && d.status) {
      if (d.status === "AWARDED") throw new HttpError(400, "Use the award action to award a quotation");
      if (!canTransition(existing.status as QStatus, d.status)) throw new HttpError(400, `Cannot move from ${existing.status} to ${d.status}`);
    }
    if (!existing) {
      if (d.status === "AWARDED") throw new HttpError(400, "Create as Quoted, then award");
      const issued = d.issuedOn ?? new Date();
      return { ...d, issuedOn: issued, validUntil: d.validUntil ?? defaultValidUntil(issued) };
    }
    return d;
  },
});

r.post("/:id/award", allow(), ah(async (req, res) => {
  const body = z.object({ code: z.string().trim().min(1).max(40), name: z.string().trim().min(1).max(200), location: z.string().max(200).optional(), startDate: isoDate.optional() }).parse(req.body);
  const q = await prisma.quotation.findFirst({ where: { id: req.params.id, deletedAt: null } });
  if (!q) throw notFound();
  if (!canTransition(q.status as QStatus, "AWARDED") || q.status === "AWARDED") throw new HttpError(400, `Quotation is ${q.status}`);
  const value = Number(q.value), gstRate = Number(q.gstRate);
  const project = await prisma.$transaction(async (tx) => {
    const updated = await tx.quotation.update({ where: { id: q.id }, data: { status: "AWARDED" } });
    await audit(tx, req.user?.id, "quotation", q.id, "award", q, updated);
    const p = await tx.project.create({ data: { ...body, client: q.client, value, gstRate, quotationId: q.id,
      milestones: { create: buildMilestones(value, gstRate) },
      approvals: { create: DEFAULT_STAGES.map(([authority, stage], i) => ({ authority, stage, seq: i + 1 })) } } });
    await audit(tx, req.user?.id, "project", p.id, "create", null, p);
    return p;
  });
  res.status(201).json(project);
}));

r.get("/alerts/expiring", allow("ACCOUNTS"), ah(async (_req, res) => {
  const rows = await prisma.quotation.findMany({ where: { deletedAt: null, status: { in: ["QUOTED", "NEGOTIATING"] } }, orderBy: { validUntil: "asc" } });
  res.json(rows.map(out).filter((q) => q.expiry !== "valid"));
}));
export default r;
