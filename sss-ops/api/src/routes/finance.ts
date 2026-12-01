import { Router } from "express";
import { z } from "zod";
import { crud } from "../lib/crud.js";
import { prisma } from "../lib/db.js";
import { allow } from "../lib/auth.js";
import { audit } from "../lib/audit.js";
import { ah, HttpError, isoDate, money, notFound } from "../lib/http.js";
import { ledgerView, PROMOTER_TAGS, promoterRule } from "../domain/ledger.js";
import { maskSensitive, sealSensitive } from "./procurement.js";

const party = { party: z.enum(["COMPANY", "PROMOTER"]).default("COMPANY"), promoterId: z.string().optional().nullable(), promoterTag: z.enum(PROMOTER_TAGS).optional().nullable() };
const expenseBase = z.object({ date: isoDate, amount: money.positive(), category: z.string().trim().min(1).max(60), description: z.string().max(1000).optional().nullable(),
  receiptKey: z.string().optional().nullable(), projectId: z.string().optional().nullable(), ...party });
const ledgerBase = z.object({ date: isoDate, direction: z.enum(["IN", "OUT"]), amount: money.positive(), category: z.string().trim().min(1).max(60),
  description: z.string().max(1000).optional().nullable(), reference: z.string().max(100).optional().nullable(), ...party });
export const expenseSchema = promoterRule(expenseBase);
export const ledgerSchema = promoterRule(ledgerBase);

const recheck = (schema: z.ZodTypeAny, base: z.AnyZodObject) => (d: any, existing?: any) => {
  if (!existing) return d;
  const merged = { ...base.partial().parse(existing), ...d };
  schema.parse(merged);
  return d;
};

export const expenses = crud({ model: "expense", create: expenseSchema, update: expenseBase.partial(), read: ["ENGINEER", "ACCOUNTS"], write: ["ENGINEER", "ACCOUNTS"],
  filters: ["status", "projectId", "party"], search: ["category", "description"], orderBy: { date: "desc" },
  include: { promoter: { select: { id: true, name: true } }, project: { select: { code: true } } },
  before: (d, existing) => {
    if (existing && existing.status !== "PENDING") throw new HttpError(400, "Approved or rejected expenses cannot be edited");
    return recheck(expenseSchema, expenseBase)(d, existing);
  } });

const decide = (status: "APPROVED" | "REJECTED") => ah(async (req, res) => {
  const e = await prisma.expense.findFirst({ where: { id: req.params.id, deletedAt: null } });
  if (!e) throw notFound();
  if (e.status !== "PENDING") throw new HttpError(400, `Expense already ${e.status}`);
  const row = await prisma.$transaction(async (tx) => {
    const u = await tx.expense.update({ where: { id: e.id }, data: { status, approvedById: req.user!.id, approvedAt: new Date() } });
    await audit(tx, req.user?.id, "expense", e.id, status.toLowerCase(), e, u);
    if (status === "APPROVED") {
      const l = await tx.ledgerEntry.create({ data: { date: e.date, direction: "OUT", amount: e.amount, party: e.party, promoterId: e.promoterId,
        promoterTag: e.promoterTag, category: e.category, description: e.description, expenseId: e.id } });
      await audit(tx, req.user?.id, "ledgerEntry", l.id, "create", null, l);
    }
    return u;
  });
  res.json(row);
});
expenses.post("/:id/approve", allow(), decide("APPROVED"));
expenses.post("/:id/reject", allow(), decide("REJECTED"));

export const ledger = crud({ model: "ledgerEntry", create: ledgerSchema, update: ledgerBase.partial(), read: ["ACCOUNTS"], write: ["ACCOUNTS"],
  filters: ["party", "direction", "promoterId", "promoterTag"], search: ["category", "description", "reference"], orderBy: { date: "desc" },
  include: { promoter: { select: { id: true, name: true } } }, before: recheck(ledgerSchema, ledgerBase) });

export const ledgerSummary = Router();
ledgerSummary.get("/ledger-summary", allow("ACCOUNTS"), ah(async (req, res) => {
  const q = z.object({ from: isoDate.optional(), to: isoDate.optional() }).parse(req.query);
  const rows = await prisma.ledgerEntry.findMany({ where: { deletedAt: null, date: { gte: q.from, lte: q.to } } });
  const byPromoter = await prisma.promoter.findMany({ where: { deletedAt: null }, select: { id: true, name: true } });
  res.json({ ...ledgerView(rows), promoters: byPromoter.map((p) => ({ ...p, ...ledgerView(rows.filter((r) => r.promoterId === p.id)).promoter })) });
}));

const PAN = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
const promoterSchema = z.object({ name: z.string().trim().min(1).max(200),
  pan: z.string().trim().toUpperCase().regex(PAN, "Invalid PAN").optional().nullable(),
  aadhaar: z.string().trim().regex(/^[0-9]{12}$/, "Invalid Aadhaar").optional().nullable(),
  bankAccount: z.string().trim().regex(/^[0-9]{6,20}$/).optional().nullable() });
const PF = { pan: "panEnc", aadhaar: "aadhaarEnc", bankAccount: "bankAccountEnc" };
export const promoters = crud({ model: "promoter", create: promoterSchema, update: promoterSchema.partial(), read: ["ACCOUNTS"], write: [],
  orderBy: { name: "asc" }, before: (d) => sealSensitive(d, PF), out: (r) => maskSensitive(r, PF) });
