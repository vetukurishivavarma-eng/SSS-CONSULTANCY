import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { buildMilestones } from "../src/domain/billing.js";
import { DEFAULT_STAGES } from "../src/domain/approvals.js";
import { standardCalendar } from "../src/domain/compliance.js";
import { addDays } from "../src/domain/money.js";

const prisma = new PrismaClient();
const pw = process.env.SEED_PASSWORD ?? "ChangeMe@123";

async function main() {
  if (await prisma.user.count()) return console.log("Already seeded");
  const hash = await bcrypt.hash(pw, 12);
  await prisma.user.createMany({ data: [
    { name: "Director", email: "director@example.com", passwordHash: hash, role: "DIRECTOR" },
    { name: "Site Engineer", email: "engineer@example.com", passwordHash: hash, role: "ENGINEER" },
    { name: "Accounts", email: "accounts@example.com", passwordHash: hash, role: "ACCOUNTS" },
  ] });
  const now = new Date();
  await prisma.quotation.createMany({ data: [
    { refNo: "SSS/Q/001", client: "[Client A]", scope: "[Private siding – approvals and design]", value: 2500000, validUntil: addDays(now, 5) },
    { refNo: "SSS/Q/002", client: "[Client B]", scope: "[Track and OHE works]", value: 8000000, status: "NEGOTIATING", validUntil: addDays(now, 45) },
  ] });
  const value = 5000000;
  const project = await prisma.project.create({ data: { code: "P-001", name: "[Project name]", client: "[Client C]", location: "[Location]", value,
    milestones: { create: buildMilestones(value) },
    approvals: { create: DEFAULT_STAGES.map(([authority, stage], i) => ({ authority, stage, seq: i + 1, dueDate: i === 0 ? addDays(now, -3) : null, status: i === 0 ? "SUBMITTED" as const : "NOT_STARTED" as const })) } } });
  const vendor = await prisma.vendor.create({ data: { name: "[Vendor name]" } });
  await prisma.purchaseOrder.create({ data: { poNo: "PO-001", vendorId: vendor.id, projectId: project.id, status: "ISSUED", advancePaid: 100000,
    items: { create: [
      { category: "RAILS", description: "[60 kg rail]", unit: "MT", qtyOrdered: 10, rate: 65000 },
      { category: "SLEEPERS", description: "[PSC sleeper]", unit: "Nos", qtyOrdered: 500, rate: 2800 },
    ] } } });
  await prisma.promoter.create({ data: { name: "[Promoter name]" } });
  await prisma.complianceItem.createMany({ data: standardCalendar(now) as any });
  await prisma.siteReport.create({ data: { clientId: "seed-report-0001", projectId: project.id, date: now, manpower: 12,
    work: [{ item: "Sleeper laying", qty: 40, unit: "Nos" }], issues: "[Placeholder]" } });
  console.log(`Seeded. Users: director/engineer/accounts@example.com, password: ${process.env.SEED_PASSWORD ? "(SEED_PASSWORD)" : pw}`);
}
main().finally(() => prisma.$disconnect());
