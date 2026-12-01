import { describe, it, expect, vi } from "vitest";
import { handleEnquiry, RATE_LIMIT, type Deps } from "./enquiry";
import { enquirySchema } from "./validation";

const good = { name: "Ravi Kumar", email: "ravi@example.com", phone: "+91 98480 00000", company: "Acme", message: "Need a private siding feasibility study." };
const deps = (n = 0): Deps & { save: ReturnType<typeof vi.fn>; notify: ReturnType<typeof vi.fn> } =>
  ({ countRecent: vi.fn(async () => n), save: vi.fn(async () => {}), notify: vi.fn(async () => {}) });

describe("enquirySchema", () => {
  it("strips tags/control chars and lowercases email", () => {
    const r = enquirySchema.parse({ ...good, name: "<b>Ravi</b>\u0007", email: " RAVI@Example.com " });
    expect(r.name).toBe("bRavi/b");
    expect(r.email).toBe("ravi@example.com");
  });
  it("rejects short message and bad phone", () => {
    const r = enquirySchema.safeParse({ ...good, message: "hi", phone: "abc" });
    expect(r.success).toBe(false);
  });
});

describe("handleEnquiry", () => {
  it("stores and notifies a valid enquiry", async () => {
    const d = deps();
    const r = await handleEnquiry(good, "1.2.3.4", d);
    expect(r).toEqual({ status: 201, body: { ok: true } });
    expect(d.save).toHaveBeenCalledWith(expect.objectContaining({ ip: "1.2.3.4", email: "ravi@example.com" }));
    expect(d.notify).toHaveBeenCalled();
  });
  it("returns typed field errors", async () => {
    const r = await handleEnquiry({ ...good, email: "nope" }, "ip", deps());
    expect(r.status).toBe(400);
    expect(r.body).toMatchObject({ ok: false, error: "validation", fields: { email: expect.any(String) } });
  });
  it("silently drops honeypot hits", async () => {
    const d = deps();
    const r = await handleEnquiry({ ...good, website: "http://spam" }, "ip", d);
    expect(r.status).toBe(200);
    expect(d.save).not.toHaveBeenCalled();
  });
  it("rate limits after 5 per hour", async () => {
    const r = await handleEnquiry(good, "ip", deps(RATE_LIMIT));
    expect(r).toEqual({ status: 429, body: { ok: false, error: "rate_limited" } });
  });
  it("still succeeds when email fails", async () => {
    const d = deps(); d.notify.mockRejectedValueOnce(new Error("resend down"));
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect((await handleEnquiry(good, "ip", d)).status).toBe(201);
  });
});
