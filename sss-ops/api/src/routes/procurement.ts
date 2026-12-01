import { Router } from "express";
import { z } from "zod";
import { crud } from "../lib/crud.js";
import { prisma } from "../lib/db.js";
import { allow } from "../lib/auth.js";
import { audit } from "../lib/audit.js";
import { ah, HttpError, isoDate, money, notFound } from "../lib/http.js";
import { encrypt, mask } from "../lib/crypto.js";
import { poSummary } from "../domain/procurement.js";
import { num } from "../domain/money.js";

const PAN = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
const vendorSchema = z.object({
  name: z.string().trim().min(1).max(200), gstin: z.string().trim().toUpperCase().regex(/^[0-9A-Z]{15}$/).optional().nullable(),
  phone: z.string().max(20).optional().nullable(), email: z.string().email().optional().nullable(),
  pan: z.string().trim().toUpperCase().regex(PAN, "Invalid PAN").optional().nullable(),
  bankAccount: z.string().trim().regex(/^[0-9]{6,20}$/, "Invalid account number").optional().nullable(),
  ifsc: z.string().trim().toUpperCase().regex(/^[A-Z]{4}0[A-Z0-9]{6}$/).optional().nullable(),
});
export const sealSensitive = (d: any, fields: Record<string, string>) => {
  const o = { ...d };
  for (const [plain, enc] of Object.entries(fields)) if (plain in o) { o[enc] = o[plain] ? encrypt(o[plain]) : null; delete o[plain]; }
  return o;
};
export const maskSensitive = (row: any, fields: Record<string, string>) => {
  const o = { ...row };
  for (const [plain, enc] of Object.entries(fields)) { o[plain] = mask(o[enc]); delete o[enc]; }
  return o;
};
const VF = { pan: "panEnc", bankAccount: "bankAccountEnc" };
export const vendors = crud({ model: "vendor", create: vendorSchema, update: vendorSchema.partial(), read: ["ENGINEER", "ACCOUNTS"], write: ["ENGINEER", "ACCOUNTS"],
  search: ["name", "gstin"], orderBy: { name: "asc" }, before: (d) => sealSensitive(d, VF), out: (r) => maskSensitive(r, VF) });

const CATS = ["RAILS", "SLEEPERS", "FASTENINGS", "OHE", "SIGNALLING", "OTHER"] as const;
const itemSchema = z.object({ category: z.enum(CATS), description: z.string().trim().min(1).max(300), unit: z.string().trim().min(1).max(20),
  qtyOrdered: z.coerce.number().positive(), rate: money });
const poSchema = z.object({ poNo: z.string().trim().min(1).max(40), vendorId: z.string().min(1), projectId: z.string().min(1), date: isoDate.optional(),
  status: z.enum(["DRAFT", "ISSUED", "PARTIAL", "DELIVERED", "CANCELLED"]).optional(), advancePaid: money.optional(), expectedOn: isoDate.optional().nullable(),
  items: z.array(itemSchema).min(1) });
const withSummary = (po: any) => ({ ...po, summary: poSummary((po.items ?? []).filter((i: any) => !i.deletedAt), po.advancePaid) });
const poInclude = { items: { where: { deletedAt: null } }, vendor: { select: { id: true, name: true } }, project: { select: { id: true, code: true, name: true } } };

export const purchaseOrders = crud({ model: "purchaseOrder", create: poSchema, update: poSchema.omit({ items: true }).partial(), read: ["ENGINEER", "ACCOUNTS"], write: ["ENGINEER"],
  filters: ["projectId", "vendorId", "status"], search: ["poNo"], include: poInclude, out: withSummary,
  before: (d, existing) => (existing ? d : { ...d, items: { create: d.items } }) });

export const poItems = Router();
poItems.post("/po-items/:id/delivery", allow("ENGINEER"), ah(async (req, res) => {
  const { qty } = z.object({ qty: z.coerce.number().positive() }).parse(req.body);
  const item = await prisma.poItem.findFirst({ where: { id: req.params.id, deletedAt: null } });
  if (!item) throw notFound();
  const delivered = num(item.qtyDelivered) + qty;
  if (delivered > num(item.qtyOrdered) * 1.05) throw new HttpError(400, "Delivery exceeds ordered quantity by more than 5%");
  const po = await prisma.$transaction(async (tx) => {
    const u = await tx.poItem.update({ where: { id: item.id }, data: { qtyDelivered: delivered } });
    await audit(tx, req.user?.id, "poItem", item.id, "delivery", item, u);
    const p = await tx.purchaseOrder.findUniqueOrThrow({ where: { id: item.poId }, include: poInclude });
    const s = poSummary(p.items, p.advancePaid);
    const status = s.deliveryStatus === "DELIVERED" ? "DELIVERED" : "PARTIAL";
    if (p.status !== status && p.status !== "CANCELLED") await tx.purchaseOrder.update({ where: { id: p.id }, data: { status } });
    return { ...p, status };
  });
  res.json(withSummary(po));
}));
