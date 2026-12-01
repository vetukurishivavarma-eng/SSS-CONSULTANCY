import { describe, expect, it, vi } from "vitest";
vi.stubEnv("STORAGE_DRIVER", "gdrive");
vi.stubEnv("PUBLIC_API_URL", "https://api.example.com");
const { fileUrl, rawSecret } = await import("../src/lib/storage.js");
const { verifyShare } = await import("../src/domain/documents.js");

describe("google drive storage", () => {
  it("serves Drive files via short-lived signed API URLs", async () => {
    const url = await fileUrl("site/gd/abc123", 60);
    expect(url.startsWith("https://api.example.com/raw/")).toBe(true);
    const enc = verifyShare(url.split("/raw/")[1], rawSecret());
    expect(Buffer.from(enc!, "base64url").toString()).toBe("site/gd/abc123");
  });
});
