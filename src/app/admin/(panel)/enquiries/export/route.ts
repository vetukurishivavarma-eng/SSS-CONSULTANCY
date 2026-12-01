import { desc } from "drizzle-orm";
import { auth } from "@/auth";
import { db, schema } from "@/db";

// Quote every cell; prefix formula-leading chars so Excel does not execute them.
const cell = (v: unknown) => `"${String(v ?? "").replace(/^[=+\-@\t\r]/, "'$&").replace(/"/g, '""')}"`;

export async function GET() {
  if (!(await auth())?.user) return new Response("Unauthorized", { status: 401 });
  const rows = await db.select().from(schema.enquiries).orderBy(desc(schema.enquiries.createdAt));
  const cols = ["id", "createdAt", "name", "email", "phone", "company", "message", "read", "archived"] as const;
  const csv = [cols.join(","), ...rows.map((r) => cols.map((c) => cell(c === "createdAt" ? r.createdAt.toISOString() : r[c])).join(","))].join("\r\n");
  return new Response("﻿" + csv, { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="enquiries-${new Date().toISOString().slice(0, 10)}.csv"` } });
}
