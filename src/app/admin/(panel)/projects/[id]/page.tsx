import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { db, schema } from "@/db";
import { saveProject } from "../../../actions";

type P = { params: Promise<{ id: string }>; searchParams: Promise<{ e?: string }> };

export default async function EditProject({ params, searchParams }: P) {
  const { id } = await params, { e } = await searchParams;
  const p = id === "new" ? undefined : (await db.select().from(schema.projects).where(eq(schema.projects.id, Number(id))).limit(1))[0];
  if (id !== "new" && !p) notFound();
  const L = ({ label, children }: { label: string; children: React.ReactNode }) => <label className="text-sm grid gap-1">{label}{children}</label>;
  return (
    <form action={saveProject} className="card p-6 grid gap-4 max-w-2xl">
      <h1 className="text-2xl font-bold">{p ? "Edit project" : "New project"}</h1>
      {e && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{e}</p>}
      <input type="hidden" name="id" value={p?.id ?? ""} />
      <L label="Title"><input name="title" required defaultValue={p?.title} className="field" /></L>
      <L label="Slug"><input name="slug" required pattern="[a-z0-9]+(-[a-z0-9]+)*" defaultValue={p?.slug} className="field" /></L>
      <L label="Client"><input name="client" required defaultValue={p?.client} className="field" /></L>
      <L label="Summary"><textarea name="summary" required rows={3} defaultValue={p?.summary} className="field" /></L>
      <L label="Scope"><textarea name="scope" rows={5} defaultValue={p?.scope} className="field" /></L>
      <div className="grid grid-cols-2 gap-4">
        <L label="Year"><input name="year" type="number" min={1990} max={2100} defaultValue={p?.year ?? ""} className="field" /></L>
        <L label="Status">
          <select name="status" defaultValue={p?.status ?? "proposed"} className="field">
            <option value="proposed">Upcoming / proposed</option><option value="ongoing">Ongoing</option><option value="completed">Completed</option>
          </select>
        </L>
      </div>
      <L label="Image URLs (https, one per line)"><textarea name="images" rows={3} defaultValue={p?.images.join("\n")} className="field" /></L>
      <label className="text-sm flex items-center gap-2"><input type="checkbox" name="published" defaultChecked={p?.published ?? true} /> Published</label>
      <p className="text-xs muted">Only mark a project Completed once it has actually been awarded and delivered.</p>
      <button className="btn btn-primary justify-center">Save</button>
    </form>
  );
}
