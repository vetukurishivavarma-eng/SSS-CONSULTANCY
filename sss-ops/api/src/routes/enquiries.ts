import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/db.js";
import { allow } from "../lib/auth.js";
import { ah, notFound, page, pageQuery } from "../lib/http.js";
import { audit } from "../lib/audit.js";

// Website contact-form enquiries. The table belongs to the website (public.enquiries in the shared sss-db),
// so it is read with raw SQL instead of a Prisma model in the ops schema.
type Row = { id: number; name: string; email: string; phone: string; company: string; message: string; read: boolean; archived: boolean; createdAt: Date };
const cols = `id, name, email, phone, company, message, read, archived, created_at AS "createdAt"`;
const r = Router();

r.get("/", allow("ACCOUNTS"), ah(async (req, res) => {
  const q = pageQuery.parse(req.query);
  const archived = req.query.archived === "1";
  const like = q.q ? `%${q.q}%` : null;
  const where = `archived = $1 AND ($2::text IS NULL OR name ILIKE $2 OR email ILIKE $2 OR company ILIKE $2 OR message ILIKE $2)`;
  const [items, [{ n }]] = await Promise.all([
    prisma.$queryRawUnsafe<Row[]>(`SELECT ${cols} FROM public.enquiries WHERE ${where} ORDER BY created_at DESC LIMIT $3 OFFSET $4`, archived, like, q.pageSize, (q.page - 1) * q.pageSize),
    prisma.$queryRawUnsafe<{ n: number }[]>(`SELECT count(*)::int AS n FROM public.enquiries WHERE ${where}`, archived, like),
  ]);
  res.json(page(items, n, q));
}));

r.get("/unread-count", allow("ACCOUNTS"), ah(async (_req, res) => {
  const [{ n }] = await prisma.$queryRawUnsafe<{ n: number }[]>(`SELECT count(*)::int AS n FROM public.enquiries WHERE NOT read AND NOT archived`);
  res.json({ unread: n });
}));

/** Opening an enquiry marks it read. */
r.get("/:id", allow("ACCOUNTS"), ah(async (req, res) => {
  const id = z.coerce.number().int().positive().parse(req.params.id);
  const rows = await prisma.$queryRawUnsafe<Row[]>(`UPDATE public.enquiries SET read = true WHERE id = $1 RETURNING ${cols}`, id);
  if (!rows[0]) throw notFound();
  res.json(rows[0]);
}));

r.post("/:id/archive", allow("ACCOUNTS"), ah(async (req, res) => {
  const id = z.coerce.number().int().positive().parse(req.params.id);
  const archived = z.object({ archived: z.boolean().default(true) }).parse(req.body ?? {}).archived;
  const rows = await prisma.$queryRawUnsafe<Row[]>(`UPDATE public.enquiries SET archived = $2, read = true WHERE id = $1 RETURNING ${cols}`, id, archived);
  if (!rows[0]) throw notFound();
  await audit(prisma, req.user!.id, "Enquiry", String(id), archived ? "archive" : "unarchive");
  res.json(rows[0]);
}));

export default r;
