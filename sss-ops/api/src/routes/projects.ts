import { Router } from "express";
import { z } from "zod";
import PDFDocument from "pdfkit";
import { crud } from "../lib/crud.js";
import { prisma } from "../lib/db.js";
import { allow } from "../lib/auth.js";
import { audit } from "../lib/audit.js";
import { ah, HttpError, isoDate, money, notFound } from "../lib/http.js";
import { billingSummary, buildMilestones, invoiceNumber } from "../domain/billing.js";
import { DEFAULT_STAGES } from "../domain/approvals.js";
import { num, r2, withGst } from "../domain/money.js";

const projectSchema = z.object({
  code: z.string().trim().min(1).max(40), name: z.string().trim().min(1).max(200), client: z.string().trim().min(1).max(200),
  location: z.string().max(200).optional().nullable(), value: money, gstRate: z.coerce.number().min(0).max(28).default(18),
  status: z.enum(["ACTIVE", "ON_HOLD", "COMPLETED"]).optional(), startDate: isoDate.optional().nullable(),
});

const projects = crud({
  model: "project", create: projectSchema, update: projectSchema.partial(), read: ["ENGINEER", "ACCOUNTS"], write: [],
  search: ["code", "name", "client"], filters: ["status"],
  before: (d, existing) => existing ? d : ({ ...d,
    milestones: { create: buildMilestones(d.value, d.gstRate) },
    approvals: { create: DEFAULT_STAGES.map(([authority, stage], i) => ({ authority, stage, seq: i + 1 })) } }),
});

projects.get("/:id/billing", allow("ACCOUNTS"), ah(async (req, res) => {
  const p = await prisma.project.findFirst({ where: { id: req.params.id, deletedAt: null },
    include: { milestones: { where: { deletedAt: null }, orderBy: { seq: "asc" }, include: { invoices: { where: { deletedAt: null } } } } } });
  if (!p) throw notFound();
  res.json({ project: p, summary: billingSummary(p.milestones) });
}));

projects.put("/:id/milestones", allow("ACCOUNTS"), ah(async (req, res) => {
  const plan = z.array(z.object({ name: z.string().min(1), percent: z.coerce.number().positive() })).min(1).parse(req.body);
  const p = await prisma.project.findFirst({ where: { id: req.params.id, deletedAt: null }, include: { milestones: { where: { deletedAt: null } } } });
  if (!p) throw notFound();
  if (p.milestones.some((m) => num(m.invoiced) > 0)) throw new HttpError(400, "Milestones already invoiced; edit individually");
  let rows; try { rows = buildMilestones(num(p.value), num(p.gstRate), plan.map((x) => [x.name, x.percent])); } catch (e) { throw new HttpError(400, (e as Error).message); }
  await prisma.$transaction(async (tx) => {
    await tx.milestone.updateMany({ where: { projectId: p.id, deletedAt: null }, data: { deletedAt: new Date() } });
    await tx.milestone.createMany({ data: rows.map((m) => ({ ...m, projectId: p.id })) });
    await audit(tx, req.user?.id, "project", p.id, "milestones", p.milestones, rows);
  });
  res.json(rows);
}));

export const billing = Router();
billing.post("/milestones/:id/invoice", allow("ACCOUNTS"), ah(async (req, res) => {
  const m = await prisma.milestone.findFirst({ where: { id: req.params.id, deletedAt: null }, include: { project: true } });
  if (!m) throw notFound();
  const remaining = r2(num(m.amount) - num(m.invoiced));
  const { amount } = z.object({ amount: money.optional() }).parse(req.body ?? {});
  const amt = amount ?? remaining;
  if (amt <= 0 || amt > remaining) throw new HttpError(400, `Invoice amount must be between 0 and ${remaining}`);
  const v = withGst(amt, num(m.project.gstRate));
  const inv = await prisma.$transaction(async (tx) => {
    const count = await tx.invoice.count();
    const i = await tx.invoice.create({ data: { number: invoiceNumber(count + 1), milestoneId: m.id, amount: v.amount, gst: v.gst, total: v.total } });
    await tx.milestone.update({ where: { id: m.id }, data: { invoiced: r2(num(m.invoiced) + v.total) } });
    await audit(tx, req.user?.id, "invoice", i.id, "create", null, i);
    return i;
  });
  res.status(201).json(inv);
}));

billing.post("/milestones/:id/receipt", allow("ACCOUNTS"), ah(async (req, res) => {
  const { amount, date, reference } = z.object({ amount: money.positive(), date: isoDate.optional(), reference: z.string().max(100).optional() }).parse(req.body);
  const m = await prisma.milestone.findFirst({ where: { id: req.params.id, deletedAt: null }, include: { project: true } });
  if (!m) throw notFound();
  if (r2(num(m.received) + amount) > num(m.invoiced)) throw new HttpError(400, "Receipt exceeds invoiced amount");
  const updated = await prisma.$transaction(async (tx) => {
    const u = await tx.milestone.update({ where: { id: m.id }, data: { received: r2(num(m.received) + amount) } });
    const l = await tx.ledgerEntry.create({ data: { date: date ?? new Date(), direction: "IN", amount, party: "COMPANY", category: "Client receipt",
      description: `${m.project.code} – ${m.name}`, reference } });
    await audit(tx, req.user?.id, "milestone", m.id, "receipt", m, u);
    await audit(tx, req.user?.id, "ledgerEntry", l.id, "create", null, l);
    return u;
  });
  res.json(updated);
}));

const inr = (n: unknown) => "Rs. " + num(n).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
billing.get("/invoices/:id/pdf", allow("ACCOUNTS"), ah(async (req, res) => {
  const inv = await prisma.invoice.findFirst({ where: { id: req.params.id, deletedAt: null }, include: { milestone: { include: { project: true } } } });
  if (!inv) throw notFound();
  const p = inv.milestone.project;
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `inline; filename="${inv.number.replace(/\//g, "-")}.pdf"`);
  const doc = new PDFDocument({ size: "A4", margin: 50 });
  doc.pipe(res);
  doc.fontSize(18).text("Sahasra Siva Sai Consultancy Pvt Ltd", { align: "left" });
  doc.fontSize(10).fillColor("#555").text("Railway & Infrastructure Engineering · Visakhapatnam").moveDown();
  doc.fillColor("#000").fontSize(14).text("TAX INVOICE").moveDown(0.5);
  doc.fontSize(10).text(`Invoice No: ${inv.number}`).text(`Date: ${inv.date.toLocaleDateString("en-IN")}`).moveDown(0.5);
  doc.text(`Bill to: ${p.client}`).text(`Project: ${p.code} – ${p.name}`).moveDown();
  const row = (a: string, b: string, bold = false) => { const y = doc.y; doc.font(bold ? "Helvetica-Bold" : "Helvetica").text(a, 50, y).text(b, 350, y, { width: 195, align: "right" }); doc.moveDown(0.4); };
  row("Description", "Amount", true);
  row(`Milestone ${inv.milestone.seq}: ${inv.milestone.name} (${num(inv.milestone.percent)}%)`, inr(inv.amount));
  row(`GST @ ${num(p.gstRate)}%`, inr(inv.gst));
  row("Total", inr(inv.total), true);
  doc.moveDown(2).font("Helvetica").fontSize(9).fillColor("#555").text("This is a computer-generated invoice.");
  doc.end();
}));
export default projects;
