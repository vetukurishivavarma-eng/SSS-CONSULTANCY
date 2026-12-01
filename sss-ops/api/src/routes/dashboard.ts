import { Router } from "express";
import { prisma } from "../lib/db.js";
import { ah } from "../lib/http.js";
import { billingSummary } from "../domain/billing.js";
import { num, r2, startOfDay } from "../domain/money.js";

const r = Router();
r.get("/dashboard", ah(async (req, res) => {
  const now = new Date(), today = startOfDay(now);
  const [pipeline, milestones, overdueApprovals, compliance, reports, pendingExpenses] = await Promise.all([
    prisma.quotation.findMany({ where: { deletedAt: null, status: { in: ["QUOTED", "NEGOTIATING"] } }, select: { value: true, status: true } }),
    prisma.milestone.findMany({ where: { deletedAt: null, project: { deletedAt: null } }, select: { amount: true, gst: true, invoiced: true, received: true } }),
    prisma.approval.findMany({ where: { deletedAt: null, dueDate: { lt: now }, status: { notIn: ["APPROVED", "REJECTED"] } }, include: { project: { select: { code: true } } }, orderBy: { dueDate: "asc" }, take: 10 }),
    prisma.complianceItem.findMany({ where: { deletedAt: null, doneOn: null, dueDate: { lte: new Date(now.getTime() + 7 * 86_400_000) } }, orderBy: { dueDate: "asc" }, take: 10 }),
    prisma.siteReport.findMany({ where: { deletedAt: null, date: { gte: today } }, include: { project: { select: { code: true, name: true } }, photos: { select: { id: true } } }, orderBy: { createdAt: "desc" } }),
    prisma.expense.count({ where: { deletedAt: null, status: "PENDING" } }),
  ]);
  const role = req.user!.role;
  const b = billingSummary(milestones);
  res.json({
    pipeline: role === "ENGINEER" ? null : { value: r2(pipeline.reduce((s, q) => s + num(q.value), 0)), count: pipeline.length },
    receivables: role === "ENGINEER" ? null : { receivable: b.receivable, invoiced: b.invoiced, received: b.received, unbilled: b.unbilled },
    overdueApprovals,
    compliance: role === "ENGINEER" ? [] : compliance.map((c) => ({ ...c, overdue: c.dueDate < today })),
    todayReports: reports,
    pendingExpenses,
  });
}));
export default r;
