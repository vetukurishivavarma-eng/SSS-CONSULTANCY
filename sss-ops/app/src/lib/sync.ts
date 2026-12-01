import NetInfo from "@react-native-community/netinfo";
import { AppState } from "react-native";
import * as Crypto from "expo-crypto";
import { Directory, File, Paths } from "expo-file-system";
import { db } from "./db";
import { api, ApiError, upload } from "./api";

export type QueuedPhoto = { uri: string; lat?: number | null; lng?: number | null; takenAt?: string; key?: string };
export type QueueRow = { id: string; kind: string; payload: string; files: string; created_at: number; attempts: number; last_error: string | null };

const listeners = new Set<() => void>();
export const onQueueChange = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };
const emit = () => listeners.forEach((f) => f());

function persist(uri: string) {
  const dir = new Directory(Paths.document, "queue");
  if (!dir.exists) dir.create({ intermediates: true });
  const src = new File(uri);
  const dest = new File(dir, `${Crypto.randomUUID()}.jpg`);
  src.copy(dest);
  return dest.uri;
}

export async function enqueueReport(payload: Record<string, unknown>, photos: QueuedPhoto[]) {
  const clientId = Crypto.randomUUID();
  const files = photos.map((p) => ({ ...p, uri: persist(p.uri) }));
  await (await db()).runAsync("INSERT INTO queue (id, kind, payload, files, created_at) VALUES (?, 'siteReport', ?, ?, ?)",
    clientId, JSON.stringify({ ...payload, clientId }), JSON.stringify(files), Date.now());
  emit();
  syncNow();
  return clientId;
}
export async function queued() { return (await db()).getAllAsync<QueueRow>("SELECT * FROM queue ORDER BY created_at"); }
export async function discard(id: string) {
  const d = await db();
  const row = await d.getFirstAsync<QueueRow>("SELECT * FROM queue WHERE id = ?", id);
  if (row) for (const f of JSON.parse(row.files) as QueuedPhoto[]) try { new File(f.uri).delete(); } catch {}
  await d.runAsync("DELETE FROM queue WHERE id = ?", id);
  emit();
}

let running: Promise<{ synced: number; failed: number }> | null = null;
export function syncNow() {
  running ??= (async () => {
    let synced = 0, failed = 0;
    const net = await NetInfo.fetch();
    if (!net.isConnected) return { synced, failed };
    const d = await db();
    for (const row of await queued()) {
      const files = JSON.parse(row.files) as QueuedPhoto[];
      try {
        for (const f of files) if (!f.key) {
          f.key = (await upload(f.uri, "image/jpeg", "site")).key;
          await d.runAsync("UPDATE queue SET files = ? WHERE id = ?", JSON.stringify(files), row.id);
        }
        const body = { ...JSON.parse(row.payload), photos: files.map((f) => ({ fileKey: f.key!, lat: f.lat ?? null, lng: f.lng ?? null, takenAt: f.takenAt ?? null })) };
        await api("/site-reports/sync", { body });
        for (const f of files) try { new File(f.uri).delete(); } catch {}
        await d.runAsync("DELETE FROM queue WHERE id = ?", row.id);
        synced++;
      } catch (e) {
        failed++;
        await d.runAsync("UPDATE queue SET attempts = attempts + 1, last_error = ? WHERE id = ?", (e as Error).message, row.id);
        if (!(e instanceof ApiError) || e.status === 401) break;
      }
    }
    emit();
    return { synced, failed };
  })().finally(() => { running = null; });
  return running;
}

export function startAutoSync() {
  const a = NetInfo.addEventListener((s) => { if (s.isConnected) syncNow(); });
  const b = AppState.addEventListener("change", (s) => { if (s === "active") syncNow(); });
  const t = setInterval(syncNow, 60_000);
  syncNow();
  return () => { a(); b.remove(); clearInterval(t); };
}
