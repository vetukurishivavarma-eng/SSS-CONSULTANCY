import { and, count, eq, gt } from "drizzle-orm";
import { Resend } from "resend";
import { db, schema } from "@/db";
import { enquirySchema, type ApiResult, type EnquiryInput } from "./validation";
import { logError } from "./log";

export const RATE_LIMIT = 5;
const HOUR = 60 * 60 * 1000;

export type Deps = {
  countRecent: (ip: string, since: Date) => Promise<number>;
  save: (e: EnquiryInput & { ip: string }) => Promise<void>;
  notify: (e: EnquiryInput) => Promise<void>;
};

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export const dbDeps: Deps = {
  async countRecent(ip, since) {
    const [r] = await db.select({ n: count() }).from(schema.enquiries).where(and(eq(schema.enquiries.ip, ip), gt(schema.enquiries.createdAt, since)));
    return r?.n ?? 0;
  },
  async save({ website: _w, ...e }) {
    await db.insert(schema.enquiries).values(e);
  },
  async notify(e) {
    const key = process.env.RESEND_API_KEY, to = process.env.OWNER_EMAIL;
    if (!key || !to) return;
    const { error } = await new Resend(key).emails.send({
      from: process.env.EMAIL_FROM ?? "SSS Website <onboarding@resend.dev>",
      to, replyTo: e.email,
      subject: `New enquiry: ${e.name}${e.company ? ` (${e.company})` : ""}`,
      html: `<p><b>${esc(e.name)}</b> &lt;${esc(e.email)}&gt; ${esc(e.phone)}<br>${esc(e.company)}</p><p>${esc(e.message).replace(/\n/g, "<br>")}</p>`,
    });
    if (error) throw new Error(error.message);
  },
};

export async function handleEnquiry(body: unknown, ip: string, deps: Deps = dbDeps): Promise<{ status: number; body: ApiResult }> {
  const parsed = enquirySchema.safeParse(body);
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    for (const i of parsed.error.issues) fields[String(i.path[0])] ??= i.message;
    if (fields.website) return { status: 200, body: { ok: true } }; // honeypot: pretend success
    return { status: 400, body: { ok: false, error: "validation", fields } };
  }
  try {
    if ((await deps.countRecent(ip, new Date(Date.now() - HOUR))) >= RATE_LIMIT)
      return { status: 429, body: { ok: false, error: "rate_limited" } };
    await deps.save({ ...parsed.data, ip });
  } catch (e) {
    logError("enquiry.save", e);
    return { status: 500, body: { ok: false, error: "server" } };
  }
  try { await deps.notify(parsed.data); } catch (e) { logError("enquiry.notify", e); } // stored already; email failure is non-fatal
  return { status: 201, body: { ok: true } };
}
