import { z } from "zod";

// Strip control chars and angle brackets; output is also escaped wherever rendered.
const clean = (s: string) => s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F<>]/g, "").trim();
const str = (max: number) => z.string().max(max * 2).transform(clean).pipe(z.string().max(max));

export const enquirySchema = z.object({
  name: str(100).pipe(z.string().min(2, "Please enter your name")),
  email: z.string().trim().toLowerCase().email("Enter a valid email").max(200),
  phone: str(30).pipe(z.string().regex(/^[0-9+\-() ]*$/, "Enter a valid phone number")).default(""),
  company: str(150).default(""),
  message: str(4000).pipe(z.string().min(10, "Please add a few details (10+ characters)")),
  website: z.string().max(0, "spam").optional().default(""), // honeypot
});
export type EnquiryInput = z.infer<typeof enquirySchema>;

export type ApiError =
  | { ok: false; error: "validation"; fields: Record<string, string> }
  | { ok: false; error: "rate_limited" | "bad_origin" | "server" | "spam" };
export type ApiResult = { ok: true } | ApiError;

export const projectSchema = z.object({
  title: str(200).pipe(z.string().min(1)),
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "lowercase-with-dashes").max(120),
  client: str(200).pipe(z.string().min(1)),
  summary: str(1000).pipe(z.string().min(1)),
  scope: str(4000).default(""),
  year: z.coerce.number().int().min(1990).max(2100).optional().or(z.literal("").transform(() => undefined)),
  status: z.enum(["ongoing", "completed", "proposed"]),
  images: z.string().default("").transform((s) => s.split(/\s+/).filter(Boolean)).pipe(z.array(z.string().url().startsWith("https://")).max(12)),
  published: z.coerce.boolean().default(false),
});
