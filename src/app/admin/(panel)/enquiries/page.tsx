import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { setEnquiry } from "../../actions";

export default async function Inbox({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const archived = (await searchParams).view === "archived";
  const rows = await db.select().from(schema.enquiries).where(eq(schema.enquiries.archived, archived)).orderBy(desc(schema.enquiries.createdAt));
  const Btn = ({ id, field, value, label }: { id: number; field: string; value: boolean; label: string }) => (
    <form action={setEnquiry}><input type="hidden" name="id" value={id} /><input type="hidden" name="field" value={field} /><input type="hidden" name="value" value={String(value)} /><button className="text-sm underline">{label}</button></form>
  );
  return (
    <>
      <div className="flex flex-wrap gap-4 items-center mb-6">
        <h1 className="text-2xl font-bold">Enquiries</h1>
        <Link href="/admin/enquiries" className={archived ? "muted" : "font-semibold"}>Inbox</Link>
        <Link href="/admin/enquiries?view=archived" className={archived ? "font-semibold" : "muted"}>Archived</Link>
        <a href="/admin/enquiries/export" className="btn btn-ghost text-sm ml-auto">Export CSV</a>
      </div>
      <div className="grid gap-3">
        {rows.length === 0 && <p className="muted">Nothing here.</p>}
        {rows.map((e) => (
          <article key={e.id} className={`card p-5 ${e.read ? "" : "border-l-4 !border-l-saffron"}`}>
            <div className="flex flex-wrap gap-x-4 gap-y-1 items-baseline">
              <h2 className="font-semibold">{e.name}</h2>
              <a href={`mailto:${e.email}`} className="text-sm underline">{e.email}</a>
              {e.phone && <span className="text-sm">{e.phone}</span>}
              {e.company && <span className="text-sm muted">{e.company}</span>}
              <time className="text-xs muted ml-auto">{e.createdAt.toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}</time>
            </div>
            <p className="mt-3 whitespace-pre-line">{e.message}</p>
            <div className="mt-3 flex gap-4">
              <Btn id={e.id} field="read" value={!e.read} label={e.read ? "Mark unread" : "Mark read"} />
              <Btn id={e.id} field="archived" value={!e.archived} label={e.archived ? "Unarchive" : "Archive"} />
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
