import { describe, expect, it, vi } from "vitest";
import request from "supertest";
import { token } from "./helpers.js";
const db = vi.hoisted(() => ({ prisma: null as any }));
vi.mock("../src/lib/db.js", async () => { const { mockPrisma } = await import("./helpers.js"); db.prisma = mockPrisma(); return { prisma: db.prisma, live: {} }; });
import { createApp } from "../src/app.js";
import { poSummary } from "../src/domain/procurement.js";
import { decrypt } from "../src/lib/crypto.js";

describe("procurement", () => {
  it("computes advance vs delivered", () => {
    const s = poSummary([{ qtyOrdered: 10, qtyDelivered: 4, rate: 1000 }, { qtyOrdered: 5, qtyDelivered: 0, rate: 200 }], 8000);
    expect(s).toMatchObject({ ordered: 11000, delivered: 4000, advance: 8000, advanceUnadjusted: 4000, deliveryStatus: "PARTIAL" });
  });
  it("encrypts vendor PAN and bank account, returns masked", async () => {
    const res = await request(createApp()).post("/vendors").set("Authorization", token("ENGINEER")).send({ name: "V", pan: "abcde1234f", bankAccount: "123456789012" });
    expect(res.status).toBe(201);
    const stored = db.prisma.vendor.create.mock.calls[0][0].data;
    expect(stored.pan).toBeUndefined();
    expect(decrypt(stored.panEnc)).toBe("ABCDE1234F");
    expect(JSON.stringify(stored)).not.toContain("123456789012");
    expect(res.body.bankAccount).toBe("••••••••9012");
  });
  it("rejects PO without items", async () => {
    const res = await request(createApp()).post("/purchase-orders").set("Authorization", token("ENGINEER")).send({ poNo: "1", vendorId: "v", projectId: "p", items: [] });
    expect(res.status).toBe(400);
  });
});
