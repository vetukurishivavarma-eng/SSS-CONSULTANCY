import { z } from "zod";
import { crud } from "../lib/crud.js";
import { prisma } from "../lib/db.js";
import { allow } from "../lib/auth.js";
import { audit } from "../lib/audit.js";
import { ah, isoDate } from "../lib/http.js";

const photo = z.object({ fileKey: z.string().min(1), lat: z.number().min(-90).max(90).optional().nullable(), lng: z.number().min(-180).max(180).optional().nullable(), takenAt: isoDate.optional().nullable() });
export const reportSchema = z.object({
  clientId: z.string().min(8).max(64), projectId: z.string().min(1), date: isoDate,
  work: z.array(z.object({ item: z.string().trim().min(1).max(200), qty: z.coerce.number().nonnegative(), unit: z.string().trim().min(1).max(20) })).max(50),
  manpower: z.coerce.number().int().min(0).max(10000), issues: z.string().max(4000).optional().nullable(),
  lat: z.number().min(-90).max(90).optional().nullable(), lng: z.number().min(-180).max(180).optional().nullable(),
  photos: z.array(photo).max(20).default([]),
});
const include = { photos: { where: { deletedAt: null } }, project: { select: { code: true, name: true } } };
const r = crud({ model: "siteReport", create: reportSchema.omit({ photos: true }), update: reportSchema.omit({ photos: true, clientId: true }).partial(),
  read: ["ENGINEER", "ACCOUNTS"], write: ["ENGINEER"], filters: ["projectId"], include, orderBy: { date: "desc" } });

r.post("/sync", allow("ENGINEER"), ah(async (req, res) => {
  const d = reportSchema.parse(req.body);
  const existing = await prisma.siteReport.findUnique({ where: { clientId: d.clientId }, include });
  if (existing) return res.json(existing);
  const { photos, ...rest } = d;
  const row = await prisma.$transaction(async (tx) => {
    const c = await tx.siteReport.create({ data: { ...rest, work: rest.work, createdById: req.user!.id, photos: { create: photos } }, include });
    await audit(tx, req.user?.id, "siteReport", c.id, "create", null, c);
    return c;
  });
  res.status(201).json(row);
}));
export default r;
