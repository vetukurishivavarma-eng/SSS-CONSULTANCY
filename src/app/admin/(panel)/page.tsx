import Link from "next/link";
import { desc } from "drizzle-orm";
import { db, schema } from "@/db";
import { deleteProject } from "../actions";
import { statusLabel } from "@/lib/projects";

export default async function AdminProjects() {
  const rows = await db.select().from(schema.projects).orderBy(desc(schema.projects.createdAt));
  return (
    <>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Projects</h1>
        <Link href="/admin/projects/new" className="btn btn-primary text-sm">New project</Link>
      </div>
      <div className="card divide-y divide-[var(--line)]">
        {rows.length === 0 && <p className="p-5 muted">No projects yet.</p>}
        {rows.map((p) => (
          <div key={p.id} className="p-4 flex flex-wrap items-center gap-3">
            <div className="flex-1 min-w-48">
              <p className="font-semibold">{p.title} {!p.published && <span className="text-xs muted">(hidden)</span>}</p>
              <p className="text-sm muted">{p.client} · {statusLabel[p.status]} · /{p.slug}</p>
            </div>
            <Link href={`/admin/projects/${p.id}`} className="btn btn-ghost text-sm !py-1.5">Edit</Link>
            <form action={deleteProject}><input type="hidden" name="id" value={p.id} /><button className="btn btn-ghost text-sm !py-1.5 text-red-600">Delete</button></form>
          </div>
        ))}
      </div>
    </>
  );
}
