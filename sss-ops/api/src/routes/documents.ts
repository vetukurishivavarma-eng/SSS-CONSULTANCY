import { Router } from "express";
import multer from "multer";
import { z } from "zod";
import { crud } from "../lib/crud.js";
import { prisma } from "../lib/db.js";
import { allow } from "../lib/auth.js";
import { audit } from "../lib/audit.js";
import { env } from "../lib/env.js";
import { ah, HttpError, isoDate, notFound } from "../lib/http.js";
import { fileUrl, putFile, rawSecret, streamDrive } from "../lib/storage.js";
import { signShare, verifyShare } from "../domain/documents.js";
import { daysBetween } from "../domain/money.js";

const schema = z.object({ title: z.string().trim().min(1).max(200), fileKey: z.string().min(1), mime: z.string().max(100).optional().nullable(),
  tags: z.array(z.string().trim().min(1).max(40)).max(20).default([]), expiresOn: isoDate.optional().nullable(),
  projectId: z.string().optional().nullable(), approvalId: z.string().optional().nullable() });
const out = (d: any) => ({ ...d, expiresInDays: d.expiresOn ? daysBetween(new Date(), new Date(d.expiresOn)) : null });
export const documents = crud({ model: "document", create: schema, update: schema.partial(), read: ["ENGINEER", "ACCOUNTS"], write: ["ENGINEER", "ACCOUNTS"],
  filters: ["projectId", "approvalId"], search: ["title"], out });

documents.get("/:id/url", allow("ENGINEER", "ACCOUNTS"), ah(async (req, res) => {
  const d = await prisma.document.findFirst({ where: { id: req.params.id, deletedAt: null } });
  if (!d) throw notFound();
  res.json({ url: await fileUrl(d.fileKey) });
}));
documents.post("/:id/share", allow("ACCOUNTS"), ah(async (req, res) => {
  const { days } = z.object({ days: z.coerce.number().int().min(1).max(30).default(7) }).parse(req.body ?? {});
  const d = await prisma.document.findFirst({ where: { id: req.params.id, deletedAt: null } });
  if (!d) throw notFound();
  const expires = Date.now() + days * 86_400_000;
  await audit(prisma, req.user?.id, "document", d.id, "share", null, { expires });
  res.json({ url: `${env.PUBLIC_API_URL}/share/${signShare(d.id, expires, env.JWT_SECRET)}`, expiresAt: new Date(expires) });
}));

export const share = Router();
share.get("/share/:token", ah(async (req, res) => {
  const id = verifyShare(req.params.token, env.JWT_SECRET);
  if (!id) throw new HttpError(410, "Link expired or invalid");
  const d = await prisma.document.findFirst({ where: { id, deletedAt: null } });
  if (!d) throw notFound();
  res.redirect(await fileUrl(d.fileKey, 300));
}));

share.get("/raw/:token", ah(async (req, res) => {
  const enc = verifyShare(req.params.token, rawSecret());
  if (!enc) throw new HttpError(410, "Link expired or invalid");
  const f = await streamDrive(Buffer.from(enc, "base64url").toString());
  res.setHeader("Content-Type", f.type);
  res.setHeader("Cache-Control", "private, max-age=300");
  f.body.pipe(res);
}));

const ALLOWED = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 15 * 1024 * 1024 },
  fileFilter: (_r, f, cb) => cb(null, ALLOWED.includes(f.mimetype)) });
export const files = Router();
files.post("/files", upload.single("file"), ah(async (req, res) => {
  if (!req.file) throw new HttpError(400, "file required (jpeg, png, webp or pdf, max 15 MB)");
  const prefix = z.enum(["site", "receipts", "documents"]).catch("documents").parse(req.body?.kind);
  res.status(201).json({ key: await putFile(req.file.buffer, req.file.mimetype, prefix), mime: req.file.mimetype });
}));
files.get("/files/url", ah(async (req, res) => {
  const { key } = z.object({ key: z.string().regex(/^(site|receipts|documents)\//) }).parse(req.query);
  res.json({ url: await fileUrl(key) });
}));
