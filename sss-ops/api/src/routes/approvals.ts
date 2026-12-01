import { z } from "zod";
import { crud } from "../lib/crud.js";
import { prisma } from "../lib/db.js";
import { allow } from "../lib/auth.js";
import { ah, isoDate } from "../lib/http.js";
import { isOverdue } from "../domain/approvals.js";

const schema = z.object({
  projectId: z.string().min(1), authority: z.string().trim().min(1).max(100), stage: z.string().trim().min(1).max(200),
  seq: z.coerce.number().int().min(0).optional(),
  status: z.enum(["NOT_STARTED", "SUBMITTED", "UNDER_REVIEW", "APPROVED", "REJECTED"]).optional(),
  submittedOn: isoDate.optional().nullable(), dueDate: isoDate.optional().nullable(), approvedOn: isoDate.optional().nullable(),
  remarks: z.string().max(2000).optional().nullable(),
});
const out = (a: any) => ({ ...a, overdue: isOverdue(a) });
const r = crud({ model: "approval", create: schema, update: schema.omit({ projectId: true }).partial(), read: ["ENGINEER", "ACCOUNTS"], write: ["ENGINEER"],
  filters: ["projectId", "status"], search: ["stage", "authority"], orderBy: { seq: "asc" }, out,
  include: { documents: { where: { deletedAt: null } }, project: { select: { code: true, name: true } } },
  before: (d) => (d.status === "APPROVED" && !d.approvedOn ? { ...d, approvedOn: new Date() } : d) });

r.get("/alerts/overdue", allow("ENGINEER", "ACCOUNTS"), ah(async (_req, res) => {
  const rows = await prisma.approval.findMany({ where: { deletedAt: null, dueDate: { lt: new Date() }, status: { notIn: ["APPROVED", "REJECTED"] } },
    include: { project: { select: { code: true, name: true } } }, orderBy: { dueDate: "asc" } });
  res.json(rows.map(out).filter((a) => a.overdue));
}));
export default r;
