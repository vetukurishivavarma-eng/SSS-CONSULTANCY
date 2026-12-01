import { Router } from "express";
import { prisma } from "../lib/db.js";
import { env } from "../lib/env.js";
import { ah, HttpError } from "../lib/http.js";
import { reminderDue } from "../domain/compliance.js";
import { expiryState } from "../domain/quotation.js";
import { daysBetween } from "../domain/money.js";

export async function collectReminders(now = new Date()) {
  const msgs: { roles: string[]; title: string; body: string }[] = [];
  const comp = await prisma.complianceItem.findMany({ where: { deletedAt: null, doneOn: null } });
  for (const c of comp) if (reminderDue(c, now)) msgs.push({ roles: ["DIRECTOR", "ACCOUNTS"], title: `Due in ${daysBetween(now, c.dueDate)} day(s)`, body: c.title });
  const qs = await prisma.quotation.findMany({ where: { deletedAt: null, status: { in: ["QUOTED", "NEGOTIATING"] } } });
  for (const q of qs) if (expiryState(q.validUntil, q.status, now) === "expiring" && [7, 3, 1].includes(daysBetween(now, q.validUntil)))
    msgs.push({ roles: ["DIRECTOR"], title: "Quotation expiring", body: `${q.refNo} (${q.client}) valid till ${q.validUntil.toDateString()}` });
  const ap = await prisma.approval.findMany({ where: { deletedAt: null, dueDate: { lt: now }, status: { notIn: ["APPROVED", "REJECTED"] } }, include: { project: true } });
  if (ap.length) msgs.push({ roles: ["DIRECTOR", "ENGINEER"], title: `${ap.length} approval(s) overdue`, body: ap.slice(0, 3).map((a) => `${a.project.code}: ${a.stage}`).join("; ") });
  return msgs;
}

const r = Router();
r.post("/jobs/reminders", ah(async (req, res) => {
  if (!env.JOB_SECRET || req.headers["x-job-secret"] !== env.JOB_SECRET) throw new HttpError(401, "Unauthorized");
  const msgs = await collectReminders();
  const tokens = await prisma.pushToken.findMany({ where: { user: { deletedAt: null } }, include: { user: { select: { role: true } } } });
  const batch = msgs.flatMap((m) => tokens.filter((t) => m.roles.includes(t.user.role)).map((t) => ({ to: t.token, title: m.title, body: m.body, sound: "default" })));
  for (let i = 0; i < batch.length; i += 100)
    await fetch("https://exp.host/--/api/v2/push/send", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(batch.slice(i, i + 100)) });
  res.json({ reminders: msgs.length, sent: batch.length });
}));
export default r;
