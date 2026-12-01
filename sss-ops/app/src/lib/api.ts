import * as SecureStore from "expo-secure-store";
import { apiUrl } from "./config";

export type Role = "DIRECTOR" | "ENGINEER" | "ACCOUNTS";
export type User = { id: string; name: string; role: Role };
export type Page<T> = { items: T[]; total: number; page: number; pageSize: number };
export class ApiError extends Error {
  constructor(public status: number, message: string, public fields?: Record<string, string[]>) { super(message); }
}

let access: string | null = null;
let refresh: string | null = null;
let onSignedOut: () => void = () => {};
export const setSignedOutHandler = (fn: () => void) => { onSignedOut = fn; };

export async function loadSession(): Promise<User | null> {
  access = await SecureStore.getItemAsync("at");
  refresh = await SecureStore.getItemAsync("rt");
  const u = await SecureStore.getItemAsync("user");
  return refresh && u ? (JSON.parse(u) as User) : null;
}
export async function saveSession(a: string, r: string, user: User) {
  access = a; refresh = r;
  await Promise.all([SecureStore.setItemAsync("at", a), SecureStore.setItemAsync("rt", r), SecureStore.setItemAsync("user", JSON.stringify(user))]);
}
export async function clearSession() {
  const r = refresh;
  access = refresh = null;
  await Promise.all(["at", "rt", "user"].map((k) => SecureStore.deleteItemAsync(k)));
  if (r) fetch(`${apiUrl()}/auth/logout`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ refreshToken: r }) }).catch(() => {});
}

let refreshing: Promise<boolean> | null = null;
function tryRefresh() {
  refreshing ??= (async () => {
    if (!refresh) return false;
    try {
      const res = await fetch(`${apiUrl()}/auth/refresh`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ refreshToken: refresh }) });
      if (!res.ok) return false;
      const j = await res.json();
      await saveSession(j.accessToken, j.refreshToken, j.user);
      return true;
    } catch { return false; }
  })().finally(() => { refreshing = null; });
  return refreshing;
}

type Opts = { method?: string; body?: unknown; form?: FormData; raw?: boolean };
export async function api<T = any>(path: string, o: Opts = {}, retried = false): Promise<T> {
  const headers: Record<string, string> = { Accept: "application/json" };
  if (access) headers.Authorization = `Bearer ${access}`;
  if (o.body !== undefined) headers["Content-Type"] = "application/json";
  const res = await fetch(`${apiUrl()}${path}`, { method: o.method ?? (o.body || o.form ? "POST" : "GET"), headers, body: o.form ?? (o.body !== undefined ? JSON.stringify(o.body) : undefined) });
  if (res.status === 401 && !retried && !path.startsWith("/auth/")) {
    if (await tryRefresh()) return api<T>(path, o, true);
    await clearSession(); onSignedOut();
  }
  if (res.status === 204) return undefined as T;
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, json.error ?? `HTTP ${res.status}`, json.details?.fieldErrors);
  return json as T;
}
export const authHeader = () => (access ? { Authorization: `Bearer ${access}` } : {});

export async function upload(uri: string, mime: string, kind: "site" | "receipts" | "documents") {
  const form = new FormData();
  const name = uri.split("/").pop() ?? "file";
  form.append("kind", kind);
  form.append("file", { uri, name, type: mime } as any);
  return api<{ key: string; mime: string }>("/files", { form });
}
