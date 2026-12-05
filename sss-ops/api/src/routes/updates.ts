import { Router, type Request } from "express";
import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { env } from "../lib/env.js";
import { ah, HttpError } from "../lib/http.js";

export const UPDATES_DIR = path.resolve(process.env.UPDATES_DIR ?? "updates");
const MIME: Record<string, string> = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", webp: "image/webp", ttf: "font/ttf", otf: "font/otf", json: "application/json", js: "application/javascript", hbc: "application/javascript" };
const safe = (s: string) => /^[A-Za-z0-9._-]+$/.test(s);
const hashB64Url = (b: Buffer) => crypto.createHash("sha256").update(b).digest("base64url");
const md5 = (b: Buffer) => crypto.createHash("md5").update(b).digest("hex");
const uuidFrom = (hex: string) => `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;

export async function latestUpdateDir(runtimeVersion: string) {
  if (!safe(runtimeVersion)) return null;
  const base = path.join(UPDATES_DIR, runtimeVersion);
  const dirs = await fs.readdir(base).catch(() => [] as string[]);
  const ok = dirs.filter((d) => /^\d+$/.test(d)).sort((a, b) => Number(b) - Number(a));
  return ok[0] ? path.join(base, ok[0]) : null;
}

async function asset(dir: string, relRaw: string, ext: string | null, runtimeVersion: string, isLaunch: boolean) {
  const rel = relRaw.replace(/\\/g, "/"); // updates exported on Windows list paths as assets\<hash>
  const buf = await fs.readFile(path.join(dir, rel));
  const update = path.basename(dir);
  return {
    hash: hashB64Url(buf), key: md5(buf), fileExtension: isLaunch ? ".bundle" : `.${ext}`,
    contentType: isLaunch ? "application/javascript" : MIME[ext ?? ""] ?? "application/octet-stream",
    url: `${env.PUBLIC_API_URL}/updates/assets?runtimeVersion=${encodeURIComponent(runtimeVersion)}&update=${update}&asset=${encodeURIComponent(rel)}`,
  };
}

export async function buildManifest(dir: string, runtimeVersion: string, platform: "android" | "ios") {
  const metaBuf = await fs.readFile(path.join(dir, "metadata.json"));
  const meta = JSON.parse(metaBuf.toString());
  const pm = meta.fileMetadata?.[platform];
  if (!pm) throw new HttpError(404, `No ${platform} bundle in update`);
  const expoConfig = JSON.parse(await fs.readFile(path.join(dir, "expoConfig.json"), "utf8").catch(() => "{}"));
  return {
    id: uuidFrom(crypto.createHash("sha256").update(metaBuf).digest("hex")),
    createdAt: new Date(Number(path.basename(dir))).toISOString(),
    runtimeVersion,
    launchAsset: await asset(dir, pm.bundle, null, runtimeVersion, true),
    assets: await Promise.all((pm.assets ?? []).map((a: { path: string; ext: string }) => asset(dir, a.path, a.ext, runtimeVersion, false))),
    metadata: {},
    extra: { expoClient: expoConfig },
  };
}

function multipart(parts: { name: string; body: unknown }[]) {
  const boundary = `sssops-${crypto.randomUUID()}`;
  const body = parts.map((p) => `--${boundary}\r\nContent-Type: application/json; charset=utf-8\r\nContent-Disposition: form-data; name="${p.name}"\r\n\r\n${JSON.stringify(p.body)}\r\n`).join("") + `--${boundary}--\r\n`;
  return { boundary, body };
}
const hdr = (req: Request, name: string) => (req.header(name) ?? (req.query[name] as string | undefined) ?? "").toString();

const r = Router();
r.get("/updates/manifest", ah(async (req, res) => {
  const platform = hdr(req, "expo-platform");
  const runtimeVersion = hdr(req, "expo-runtime-version");
  const protocol = Number(hdr(req, "expo-protocol-version") || 0);
  if (platform !== "android" && platform !== "ios") throw new HttpError(400, "Unsupported platform");
  if (!runtimeVersion) throw new HttpError(400, "Missing runtime version");
  const dir = await latestUpdateDir(runtimeVersion);
  res.setHeader("expo-protocol-version", "1");
  res.setHeader("expo-sfv-version", "0");
  res.setHeader("cache-control", "private, max-age=0");
  let parts;
  if (!dir) {
    if (protocol < 1) throw new HttpError(404, "No update");
    parts = [{ name: "directive", body: { type: "noUpdateAvailable" } }];
  } else {
    const manifest = await buildManifest(dir, runtimeVersion, platform);
    parts = protocol >= 1 && hdr(req, "expo-current-update-id") === manifest.id
      ? [{ name: "directive", body: { type: "noUpdateAvailable" } }]
      : [{ name: "manifest", body: manifest }, { name: "extensions", body: { assetRequestHeaders: {} } }];
  }
  // One line per phone check, visible in Render app logs (free plan has no request logs).
  console.log(`[ota] rv=${runtimeVersion} platform=${platform} proto=${protocol} current=${hdr(req, "expo-current-update-id") || "-"} embedded=${hdr(req, "expo-embedded-update-id") || "-"} -> ${parts[0].name === "manifest" ? `manifest ${(parts[0].body as any).id}` : "noUpdate"}`);
  const { boundary, body } = multipart(parts);
  res.setHeader("content-type", `multipart/mixed; boundary=${boundary}`);
  res.send(Buffer.from(body)); // Buffer: Express would otherwise append "; charset=utf-8" after the boundary
}));

r.get("/updates/assets", ah(async (req, res) => {
  const { runtimeVersion = "", update = "", asset: rel = "" } = req.query as Record<string, string>;
  if (!safe(runtimeVersion) || !/^\d+$/.test(update)) throw new HttpError(400, "Bad request");
  const dir = path.join(UPDATES_DIR, runtimeVersion, update);
  const file = path.resolve(dir, rel);
  if (!file.startsWith(dir + path.sep)) throw new HttpError(400, "Bad asset path");
  const buf = await fs.readFile(file).catch(() => null);
  if (rel.includes("_expo/static/js")) console.log(`[ota] bundle download rv=${runtimeVersion} update=${update} ok=${!!buf}`);
  if (!buf) throw new HttpError(404, "Asset not found");
  const ext = path.extname(file).slice(1);
  res.setHeader("content-type", rel.includes("_expo/static/js") ? "application/javascript" : MIME[ext] ?? "application/octet-stream");
  res.setHeader("cache-control", "public, max-age=31536000, immutable");
  res.send(buf);
}));
export default r;
