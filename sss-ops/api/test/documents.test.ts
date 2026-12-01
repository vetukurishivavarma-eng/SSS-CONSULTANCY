import { describe, expect, it } from "vitest";
import { signShare, verifyShare } from "../src/domain/documents.js";
import { decrypt, encrypt, mask } from "../src/lib/crypto.js";

describe("documents & sensitive data", () => {
  it("share links verify and expire", () => {
    const t = signShare("doc1", Date.now() + 1000, "s");
    expect(verifyShare(t, "s")).toBe("doc1");
    expect(verifyShare(t, "other")).toBeNull();
    expect(verifyShare(t.replace("doc1", "doc2"), "s")).toBeNull();
    expect(verifyShare(signShare("doc1", Date.now() - 1, "s"), "s")).toBeNull();
  });
  it("AES-GCM round-trips and masks", () => {
    const e = encrypt("123456789012");
    expect(e).not.toContain("1234");
    expect(decrypt(e)).toBe("123456789012");
    expect(mask(e)).toBe("••••••••9012");
    expect(() => decrypt(e.slice(0, -4) + "AAAA")).toThrow();
  });
});
