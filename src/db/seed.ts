import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { projects } from "./schema";

const sql = postgres(process.env.DATABASE_URL!, { max: 1 });
const db = drizzle(sql);
// Placeholders only: status "proposed" so nothing unawarded is shown as completed.
await db.insert(projects).values([1, 2, 3].map((n) => ({
  title: "[Project name]",
  slug: `placeholder-${n}`,
  client: "[Client]",
  summary: "Project details will be published once the engagement is confirmed.",
  scope: "",
  status: "proposed" as const,
}))).onConflictDoNothing();
await sql.end();
console.log("seeded");
