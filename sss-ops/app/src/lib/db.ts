import * as SQLite from "expo-sqlite";
let p: Promise<SQLite.SQLiteDatabase> | null = null;
export const db = () => (p ??= SQLite.openDatabaseAsync("sssops.db").then(async (d) => {
  await d.execAsync(`PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS queue (id TEXT PRIMARY KEY NOT NULL, kind TEXT NOT NULL, payload TEXT NOT NULL, files TEXT NOT NULL,
      created_at INTEGER NOT NULL, attempts INTEGER NOT NULL DEFAULT 0, last_error TEXT);
    CREATE TABLE IF NOT EXISTS cache (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL, updated_at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS kv (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);`);
  return d;
}));
export async function cacheSet(key: string, value: unknown) {
  await (await db()).runAsync("INSERT OR REPLACE INTO cache (key, value, updated_at) VALUES (?, ?, ?)", key, JSON.stringify(value), Date.now());
}
export async function cacheGet<T>(key: string): Promise<T | null> {
  const r = await (await db()).getFirstAsync<{ value: string }>("SELECT value FROM cache WHERE key = ?", key);
  return r ? (JSON.parse(r.value) as T) : null;
}
export async function kvGet(key: string) { return (await (await db()).getFirstAsync<{ value: string }>("SELECT value FROM kv WHERE key = ?", key))?.value ?? null; }
export async function kvSet(key: string, value: string) { await (await db()).runAsync("INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)", key, value); }
