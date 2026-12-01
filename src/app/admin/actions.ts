"use server";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db, schema } from "@/db";
import { requireAdmin } from "@/auth";
import { projectSchema } from "@/lib/validation";
import { logError } from "@/lib/log";

const id = (fd: FormData) => Number(fd.get("id"));
const refresh = () => { revalidatePath("/"); revalidatePath("/admin"); revalidatePath("/projects/[slug]", "page"); };

export async function saveProject(fd: FormData) {
  await requireAdmin();
  const parsed = projectSchema.safeParse({ ...Object.fromEntries(fd), published: fd.get("published") === "on" });
  if (!parsed.success) redirect(`/admin/projects/${fd.get("id") || "new"}?e=${encodeURIComponent(parsed.error.issues.map((i) => `${String(i.path[0])}: ${i.message}`).join("; "))}`);
  try {
    if (id(fd)) await db.update(schema.projects).set(parsed.data).where(eq(schema.projects.id, id(fd)));
    else await db.insert(schema.projects).values(parsed.data);
  } catch (e) {
    logError("saveProject", e);
    redirect(`/admin/projects/${fd.get("id") || "new"}?e=${encodeURIComponent("Save failed (slug must be unique)")}`);
  }
  refresh();
  redirect("/admin");
}

export async function deleteProject(fd: FormData) {
  await requireAdmin();
  await db.delete(schema.projects).where(eq(schema.projects.id, id(fd)));
  refresh();
}

export async function setEnquiry(fd: FormData) {
  await requireAdmin();
  const field = fd.get("field");
  if (field !== "read" && field !== "archived") return;
  await db.update(schema.enquiries).set({ [field]: fd.get("value") === "true" }).where(eq(schema.enquiries.id, id(fd)));
  revalidatePath("/admin/enquiries");
}
