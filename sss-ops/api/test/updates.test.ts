import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import request from "supertest";
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "upd-"));
vi.stubEnv("UPDATES_DIR", tmp);
vi.stubEnv("PUBLIC_API_URL", "https://api.example.com");
vi.mock("../src/lib/db.js", async () => { const { mockPrisma } = await import("./helpers.js"); return { prisma: mockPrisma(), live: {} }; });
const { createApp } = await import("../src/app.js");

describe("self-hosted OTA updates", () => {
  beforeAll(() => {
    const d = path.join(tmp, "1.0.0", "1764590000000");
    fs.mkdirSync(path.join(d, "_expo/static/js/android"), { recursive: true });
    fs.mkdirSync(path.join(d, "assets"), { recursive: true });
    fs.writeFileSync(path.join(d, "_expo/static/js/android/entry-abc.hbc"), "bundle");
    fs.writeFileSync(path.join(d, "assets/icon1"), "png");
    fs.writeFileSync(path.join(d, "metadata.json"), JSON.stringify({ version: 0, bundler: "metro", fileMetadata: { android: { bundle: "_expo/static/js/android/entry-abc.hbc", assets: [{ path: "assets\\icon1", ext: "png" }] } } }));
    fs.writeFileSync(path.join(d, "expoConfig.json"), JSON.stringify({ name: "SSS Ops" }));
  });
  afterAll(() => fs.rmSync(tmp, { recursive: true, force: true }));
  const get = (rv: string, extra: Record<string, string> = {}) => request(createApp()).get("/updates/manifest")
    .set({ "expo-platform": "android", "expo-runtime-version": rv, "expo-protocol-version": "1", ...extra })
    .buffer(true).parse((r, cb) => { let d = ""; r.setEncoding("utf8"); r.on("data", (c: string) => (d += c)); r.on("end", () => cb(null, d)); })
    .then((res) => Object.assign(res, { text: res.body as string }));

  it("serves a multipart manifest with launch asset and assets", async () => {
    const res = await get("1.0.0");
    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toMatch(/^multipart\/mixed; boundary=/);
    const manifest = JSON.parse(res.text.split("\r\n\r\n")[1].split("\r\n--")[0]);
    expect(manifest.runtimeVersion).toBe("1.0.0");
    expect(manifest.launchAsset.url).toContain("/updates/assets?");
    expect(manifest.assets[0].contentType).toBe("image/png");
    const asset = await request(createApp()).get(new URL(manifest.launchAsset.url).pathname + new URL(manifest.launchAsset.url).search);
    expect(asset.status).toBe(200);
    const same = await get("1.0.0", { "expo-current-update-id": manifest.id });
    expect(same.text).toContain("noUpdateAvailable");
  });
  it("answers noUpdateAvailable for unknown runtime and blocks traversal", async () => {
    expect((await get("2.0.0")).text).toContain("noUpdateAvailable");
    expect((await request(createApp()).get("/updates/assets?runtimeVersion=1.0.0&update=1764590000000&asset=../../../etc/passwd")).status).toBe(400);
  });
});
