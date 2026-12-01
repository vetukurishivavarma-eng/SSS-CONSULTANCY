import { desc, eq, and } from "drizzle-orm";
import { db, schema } from "@/db";
import { logError } from "./log";

export async function listProjects() {
  try {
    return await db.select().from(schema.projects).where(eq(schema.projects.published, true)).orderBy(desc(schema.projects.createdAt));
  } catch (e) {
    logError("listProjects", e);
    return [];
  }
}

export async function getProject(slug: string) {
  const [p] = await db.select().from(schema.projects).where(and(eq(schema.projects.slug, slug), eq(schema.projects.published, true))).limit(1);
  return p;
}

export const statusLabel = { ongoing: "Ongoing", completed: "Completed", proposed: "Upcoming" } as const;
