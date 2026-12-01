import { z } from "zod";
import { crud } from "../lib/crud.js";
import { prisma } from "../lib/db.js";
import { allow } from "../lib/auth.js";
import { audit } from "../lib/audit.js";
import { ah, HttpError, isoDate, notFound } from "../lib/http.js";
import { isOverdueCompliance, nextDue, standardCalendar } from "../domain/compliance.js";
import { daysBetween } from "../domain/money.js";

const schema = z.object({ type: z.enum(["GSTR1", "GSTR3B", "TDS", "ROC", "UDYAM", "BANK", "OTHER"]), title: z.string().trim().min(1).max(200),
  dueDate: isoDate, recurrence: z.enum(["NONE", "MONTHLY", "QUARTERLY", "YEARLY"]).default("NONE"), notes: z.string().max(2000).optional().nullable() });
const out = (c: any) => ({ ...c, daysLeft: daysBetween(new Date(), new Date(c.dueDate)), overdue: isOverdueCompliance(c) });
const r = crud({ model: "complianceItem", create: schema, update: schema.partial(), read: ["ACCOUNTS"], write: ["ACCOUNTS"],
  filters: ["type"], search: ["title"], orderBy: { dueDate: "asc" }, out });

r.post("/:id/done", allow("ACCOUNTS"), ah(async (req, res) => {
  const c = await prisma.complianceItem.findFirst({ where: { id: req.params.id, deletedAt: null } });
  if (!c) throw notFound();
  if (c.doneOn) throw new HttpError(400, "Already done");
  const result = await prisma.$transaction(async (tx) => {
    const u = await tx.complianceItem.update({ where: { id: c.id }, data: { doneOn: new Date() } });
    await audit(tx, req.user?.id, "complianceItem", c.id, "done", c, u);
    const due = nextDue(c.dueDate, c.recurrence);
    const n = due ? await tx.complianceItem.create({ data: { type: c.type, title: c.title, dueDate: due, recurrence: c.recurrence, notes: c.notes } }) : null;
    if (n) await audit(tx, req.user?.id, "complianceItem", n.id, "create", null, n);
    return { done: u, next: n };
  });
  res.json(result);
}));

r.post("/standard-calendar", allow("ACCOUNTS"), ah(async (req, res) => {
  const items = standardCalendar(new Date());
  const created = [];
  for (const i of items) {
    const exists = await prisma.complianceItem.findFirst({ where: { title: i.title, doneOn: null, deletedAt: null } });
    if (!exists) created.push(await prisma.complianceItem.create({ data: i as any }));
  }
  for (const c of created) await audit(prisma, req.user?.id, "complianceItem", c.id, "create", null, c);
  res.status(201).json(created.map(out));
}));

r.get("/alerts/upcoming", allow("ACCOUNTS"), ah(async (_req, res) => {
  const rows = await prisma.complianceItem.findMany({ where: { deletedAt: null, doneOn: null, dueDate: { lte: new Date(Date.now() + 30 * 86_400_000) } }, orderBy: { dueDate: "asc" } });
  res.json(rows.map(out));
}));
export default r;
