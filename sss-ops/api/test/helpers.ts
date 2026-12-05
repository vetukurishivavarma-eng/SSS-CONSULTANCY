import { vi } from "vitest";
import { signAccess } from "../src/lib/auth.js";
export const token = (role: "DIRECTOR" | "ENGINEER" | "ACCOUNTS") => `Bearer ${signAccess({ id: `u-${role}`, role, name: role })}`;
export const model = () => ({ findMany: vi.fn().mockResolvedValue([]), findFirst: vi.fn().mockResolvedValue(null), findUnique: vi.fn().mockResolvedValue(null),
  count: vi.fn().mockResolvedValue(0), create: vi.fn(async ({ data }: any) => ({ id: "new", ...data })), update: vi.fn(async ({ data }: any) => ({ id: "x", ...data })),
  updateMany: vi.fn(), createMany: vi.fn(), upsert: vi.fn(), findUniqueOrThrow: vi.fn() });
export function mockPrisma() {
  const names = ["user", "refreshToken", "pushToken", "auditLog", "quotation", "project", "milestone", "invoice", "approval", "vendor", "purchaseOrder", "poItem",
    "siteReport", "sitePhoto", "promoter", "expense", "ledgerEntry", "complianceItem", "document"];
  const p: any = Object.fromEntries(names.map((n) => [n, model()]));
  p.$transaction = vi.fn(async (fn: any) => fn(p));
  p.$queryRaw = vi.fn().mockResolvedValue([1]);
  p.$queryRawUnsafe = vi.fn().mockResolvedValue([]);
  return p;
}
