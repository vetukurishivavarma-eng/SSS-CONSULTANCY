import type { Role } from "./api";
import type { TKey } from "../i18n";
import { date, inr, lakh } from "./format";

export type FieldType = "text" | "multiline" | "number" | "money" | "date" | "select" | "ref" | "file" | "tags" | "secret";
export type Field = { name: string; label: TKey; type: FieldType; options?: readonly string[]; ref?: string; required?: boolean;
  showIf?: (v: Record<string, any>) => boolean; createOnly?: boolean; fileKind?: "receipts" | "documents"; keyboard?: "email-address" | "phone-pad" };
export type Action = { label: TKey; path: (id: string) => string; roles: Role[]; show?: (row: any) => boolean; route?: (id: string) => string };
export type Badge = { text: string; tone: "ok" | "warn" | "bad" | "info" };
export type Resource = { path: string; title: TKey; read: Role[]; write: Role[]; fields: Field[];
  primary: (r: any) => string; secondary: (r: any) => string; badge?: (r: any) => Badge | null; amount?: (r: any) => string;
  actions?: Action[]; validate?: (v: Record<string, any>) => Record<string, TKey> | null; detail?: (id: string) => string; create?: string;
  normalize?: (v: Record<string, any>) => Record<string, any>; filterParam?: string; readOnly?: boolean };

const tone = (s: string): Badge["tone"] => (["AWARDED", "APPROVED", "DELIVERED", "COMPLETED"].includes(s) ? "ok" : ["LOST", "REJECTED", "CANCELLED"].includes(s) ? "bad" : ["NEGOTIATING", "UNDER_REVIEW", "PARTIAL", "PENDING", "SUBMITTED"].includes(s) ? "warn" : "info");
const promoterRule = (v: Record<string, any>) => {
  const e: Record<string, TKey> = {};
  if (v.party === "PROMOTER") { if (!v.promoterId) e.promoterId = "required"; if (!v.promoterTag) e.promoterTag = "tagRequired"; }
  return Object.keys(e).length ? e : null;
};
const partyFields: Field[] = [
  { name: "party", label: "party", type: "select", options: ["COMPANY", "PROMOTER"], required: true },
  { name: "promoterId", label: "promoter", type: "ref", ref: "promoters", showIf: (v) => v.party === "PROMOTER" },
  { name: "promoterTag", label: "promoterTag", type: "select", options: ["SALARY", "LOAN", "REIMBURSEMENT"], showIf: (v) => v.party === "PROMOTER" },
];
const clearCompany = (v: Record<string, any>) => (v.party === "COMPANY" ? { ...v, promoterId: null, promoterTag: null } : v);

export const resources: Record<string, Resource> = {
  quotations: {
    path: "/quotations", title: "quotations", read: ["ACCOUNTS"], write: [],
    fields: [
      { name: "refNo", label: "refNo", type: "text", required: true }, { name: "client", label: "client", type: "text", required: true },
      { name: "scope", label: "scope", type: "multiline", required: true }, { name: "value", label: "value", type: "money", required: true },
      { name: "gstRate", label: "gstRate", type: "number" }, { name: "issuedOn", label: "issuedOn", type: "date" }, { name: "validUntil", label: "validUntil", type: "date" },
      { name: "status", label: "status", type: "select", options: ["QUOTED", "NEGOTIATING", "LOST"] }, { name: "notes", label: "notes", type: "multiline" },
    ],
    primary: (r) => `${r.refNo} · ${r.client}`, secondary: (r) => `${date(r.validUntil)} · ${r.scope}`, amount: (r) => lakh(r.value),
    badge: (r) => (r.expiry === "expired" ? { text: "expired", tone: "bad" } : r.expiry === "expiring" ? { text: "expiring", tone: "warn" } : { text: r.status, tone: tone(r.status) }),
    actions: [{ label: "award", path: () => "", route: (id) => `/award/${id}`, roles: [], show: (r) => ["QUOTED", "NEGOTIATING"].includes(r.status) }],
    filterParam: "status",
  },
  projects: {
    path: "/projects", title: "projects", read: ["ENGINEER", "ACCOUNTS"], write: [],
    fields: [
      { name: "code", label: "code", type: "text", required: true }, { name: "name", label: "name", type: "text", required: true },
      { name: "client", label: "client", type: "text", required: true }, { name: "location", label: "location", type: "text" },
      { name: "value", label: "value", type: "money", required: true, createOnly: true }, { name: "gstRate", label: "gstRate", type: "number", createOnly: true },
      { name: "status", label: "status", type: "select", options: ["ACTIVE", "ON_HOLD", "COMPLETED"] }, { name: "startDate", label: "startDate", type: "date" },
    ],
    primary: (r) => `${r.code} · ${r.name}`, secondary: (r) => `${r.client}${r.location ? " · " + r.location : ""}`, amount: (r) => lakh(r.value),
    badge: (r) => ({ text: r.status, tone: tone(r.status) }), detail: (id) => `/project/${id}`,
  },
  approvals: {
    path: "/approvals", title: "approvals", read: ["ENGINEER", "ACCOUNTS"], write: ["ENGINEER"],
    fields: [
      { name: "projectId", label: "project", type: "ref", ref: "projects", required: true, createOnly: true },
      { name: "authority", label: "authority", type: "text", required: true }, { name: "stage", label: "stage", type: "text", required: true },
      { name: "status", label: "status", type: "select", options: ["NOT_STARTED", "SUBMITTED", "UNDER_REVIEW", "APPROVED", "REJECTED"] },
      { name: "submittedOn", label: "submittedOn", type: "date" }, { name: "dueDate", label: "dueDate", type: "date" }, { name: "approvedOn", label: "approvedOn", type: "date" },
      { name: "remarks", label: "remarks", type: "multiline" },
    ],
    primary: (r) => r.stage, secondary: (r) => `${r.project?.code ?? ""} · ${r.authority} · ${date(r.dueDate)}`,
    badge: (r) => (r.overdue ? { text: "overdue", tone: "bad" } : { text: r.status, tone: tone(r.status) }), filterParam: "projectId",
  },
  vendors: {
    path: "/vendors", title: "vendors", read: ["ENGINEER", "ACCOUNTS"], write: ["ENGINEER", "ACCOUNTS"],
    fields: [
      { name: "name", label: "name", type: "text", required: true }, { name: "gstin", label: "gstin", type: "text" },
      { name: "phone", label: "phone", type: "text", keyboard: "phone-pad" }, { name: "email", label: "email", type: "text", keyboard: "email-address" },
      { name: "pan", label: "pan", type: "secret" }, { name: "bankAccount", label: "bankAccount", type: "secret" }, { name: "ifsc", label: "ifsc", type: "text" },
    ],
    primary: (r) => r.name, secondary: (r) => [r.gstin, r.phone].filter(Boolean).join(" · "),
  },
  purchaseOrders: {
    path: "/purchase-orders", title: "purchaseOrders", read: ["ENGINEER", "ACCOUNTS"], write: ["ENGINEER"], fields: [],
    primary: (r) => `${r.poNo} · ${r.vendor?.name ?? ""}`, secondary: (r) => `${r.project?.code ?? ""} · ${r.summary?.deliveryPct ?? 0}% delivered`,
    amount: (r) => inr(r.summary?.ordered), badge: (r) => ({ text: r.status, tone: tone(r.status) }), detail: (id) => `/po/${id}`, create: "/po/new", filterParam: "projectId",
  },
  expenses: {
    path: "/expenses", title: "expenses", read: ["ENGINEER", "ACCOUNTS"], write: ["ENGINEER", "ACCOUNTS"],
    fields: [
      { name: "date", label: "date", type: "date", required: true }, { name: "amount", label: "amount", type: "money", required: true },
      { name: "category", label: "category", type: "select", options: ["Travel", "Fuel", "Food", "Site material", "Labour", "Office", "Fees", "Other"], required: true },
      { name: "description", label: "description", type: "multiline" }, { name: "projectId", label: "project", type: "ref", ref: "projects" },
      ...partyFields, { name: "receiptKey", label: "receipt", type: "file", fileKind: "receipts" },
    ],
    primary: (r) => `${r.category} · ${inr(r.amount)}`, secondary: (r) => `${date(r.date)}${r.party === "PROMOTER" ? ` · ${r.promoter?.name ?? ""} (${r.promoterTag})` : ""}`,
    badge: (r) => ({ text: r.status, tone: tone(r.status) }), validate: promoterRule, normalize: clearCompany,
    actions: [
      { label: "approve", path: (id) => `/expenses/${id}/approve`, roles: [], show: (r) => r.status === "PENDING" },
      { label: "reject", path: (id) => `/expenses/${id}/reject`, roles: [], show: (r) => r.status === "PENDING" },
    ],
    filterParam: "status",
  },
  ledger: {
    path: "/ledger", title: "ledger", read: ["ACCOUNTS"], write: ["ACCOUNTS"],
    fields: [
      { name: "date", label: "date", type: "date", required: true }, { name: "direction", label: "direction", type: "select", options: ["IN", "OUT"], required: true },
      { name: "amount", label: "amount", type: "money", required: true }, { name: "category", label: "category", type: "text", required: true },
      ...partyFields, { name: "description", label: "description", type: "multiline" }, { name: "reference", label: "reference", type: "text" },
    ],
    primary: (r) => `${r.direction === "IN" ? "+" : "−"}${inr(r.amount)} · ${r.category}`,
    secondary: (r) => `${date(r.date)} · ${r.party === "PROMOTER" ? `${r.promoter?.name ?? ""} (${r.promoterTag})` : "Company"}`,
    badge: (r) => ({ text: r.party, tone: r.party === "PROMOTER" ? "warn" : "info" }), validate: promoterRule, normalize: clearCompany, filterParam: "party",
  },
  promoters: {
    path: "/promoters", title: "promoters", read: ["ACCOUNTS"], write: [],
    fields: [{ name: "name", label: "name", type: "text", required: true }, { name: "pan", label: "pan", type: "secret" },
      { name: "aadhaar", label: "aadhaar", type: "secret" }, { name: "bankAccount", label: "bankAccount", type: "secret" }],
    primary: (r) => r.name, secondary: (r) => (r.pan ? `PAN ${r.pan}` : ""),
  },
  compliance: {
    path: "/compliance", title: "compliance", read: ["ACCOUNTS"], write: ["ACCOUNTS"],
    fields: [
      { name: "type", label: "type", type: "select", options: ["GSTR1", "GSTR3B", "TDS", "ROC", "UDYAM", "BANK", "OTHER"], required: true },
      { name: "title", label: "title", type: "text", required: true }, { name: "dueDate", label: "dueDate", type: "date", required: true },
      { name: "recurrence", label: "recurrence", type: "select", options: ["NONE", "MONTHLY", "QUARTERLY", "YEARLY"] }, { name: "notes", label: "notes", type: "multiline" },
    ],
    primary: (r) => r.title, secondary: (r) => `${date(r.dueDate)}${r.doneOn ? " · ✓" : ` · ${r.daysLeft}d`}`,
    badge: (r) => (r.doneOn ? { text: "COMPLETED", tone: "ok" } : r.overdue ? { text: "overdue", tone: "bad" } : r.daysLeft <= 7 ? { text: "PENDING", tone: "warn" } : null),
    actions: [{ label: "markDone", path: (id) => `/compliance/${id}/done`, roles: ["ACCOUNTS"], show: (r) => !r.doneOn }],
  },
  enquiries: {
    path: "/enquiries", title: "enquiries", read: ["ACCOUNTS"], write: ["ACCOUNTS"], readOnly: true, fields: [],
    primary: (r) => (r.company ? `${r.name} · ${r.company}` : r.name), secondary: (r) => `${date(r.createdAt)} · ${String(r.message).slice(0, 80)}`,
    badge: (r) => (r.read ? null : { text: "new", tone: "warn" }), detail: (id) => `/enquiry/${id}`,
  },
  users: {
    path: "/users", title: "users", read: [], write: [],
    fields: [
      { name: "name", label: "name", type: "text", required: true },
      { name: "email", label: "email", type: "text", keyboard: "email-address", required: true },
      { name: "role", label: "role", type: "select", options: ["DIRECTOR", "ACCOUNTS", "ENGINEER"], required: true },
      { name: "password", label: "password", type: "secret", required: true },
    ],
    primary: (r) => r.name, secondary: (r) => r.email,
    badge: (r) => ({ text: r.role, tone: r.role === "DIRECTOR" ? "warn" : r.role === "ACCOUNTS" ? "ok" : "info" }),
  },
  documents: {
    path: "/documents", title: "documents", read: ["ENGINEER", "ACCOUNTS"], write: ["ENGINEER", "ACCOUNTS"],
    fields: [
      { name: "title", label: "title", type: "text", required: true }, { name: "fileKey", label: "file", type: "file", fileKind: "documents", required: true, createOnly: true },
      { name: "tags", label: "tags", type: "tags" }, { name: "expiresOn", label: "expiresOn", type: "date" },
      { name: "projectId", label: "project", type: "ref", ref: "projects" },
    ],
    primary: (r) => r.title, secondary: (r) => [r.tags?.join(", "), r.expiresOn ? `exp ${date(r.expiresOn)}` : ""].filter(Boolean).join(" · "),
    badge: (r) => (r.expiresInDays != null && r.expiresInDays < 0 ? { text: "expired", tone: "bad" } : r.expiresInDays != null && r.expiresInDays <= 30 ? { text: "expiring", tone: "warn" } : null),
    filterParam: "projectId",
  },
};
