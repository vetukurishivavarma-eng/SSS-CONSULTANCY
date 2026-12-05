import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";

// A stuck migration (DB lock or dead connection) once hung a deploy for 15 min with no error.
// Fail fast and loudly instead; Render keeps the previous version live when a deploy fails.
const giveUp = setTimeout(() => { console.error("migrate: no progress after 90s, giving up"); process.exit(1); }, 90_000);
const sql = postgres(process.env.DATABASE_URL!, { max: 1, connect_timeout: 20, connection: { lock_timeout: 20_000, statement_timeout: 60_000 } });
await migrate(drizzle(sql), { migrationsFolder: "drizzle" });
await sql.end();
clearTimeout(giveUp);
console.log("migrated");
