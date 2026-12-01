import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const g = globalThis as unknown as { sql?: postgres.Sql };
const sql = g.sql ?? postgres(process.env.DATABASE_URL ?? "postgres://localhost/sss", { max: 5, prepare: false });
if (process.env.NODE_ENV !== "production") g.sql = sql;
export const db = drizzle(sql, { schema });
export { schema };
