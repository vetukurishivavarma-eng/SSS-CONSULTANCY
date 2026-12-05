import express from "express";
import helmet from "helmet";
import cors from "cors";
import rateLimit from "express-rate-limit";
import { prisma } from "./lib/db.js";
import { requireAuth } from "./lib/auth.js";
import { errorHandler } from "./lib/http.js";
import auth from "./routes/auth.js";
import quotations from "./routes/quotations.js";
import projects, { billing } from "./routes/projects.js";
import approvals from "./routes/approvals.js";
import { poItems, purchaseOrders, vendors } from "./routes/procurement.js";
import siteReports from "./routes/siteReports.js";
import { expenses, ledger, ledgerSummary, promoters } from "./routes/finance.js";
import compliance from "./routes/compliance.js";
import { documents, files, share } from "./routes/documents.js";
import dashboard from "./routes/dashboard.js";
import jobs from "./routes/jobs.js";
import updates from "./routes/updates.js";
import users, { changePassword } from "./routes/users.js";
import enquiries from "./routes/enquiries.js";
import { allow } from "./lib/auth.js";
import { ah, page, pageQuery, paginate } from "./lib/http.js";

export function createApp() {
  const app = express();
  app.set("trust proxy", 1);
  app.use(helmet());
  app.use(cors());
  app.use(express.json({ limit: "1mb" }));
  app.use(rateLimit({ windowMs: 60_000, limit: 300, standardHeaders: true, legacyHeaders: false }));

  app.get("/health", async (_req, res) => {
    try { await prisma.$queryRaw`SELECT 1`; res.json({ ok: true, db: true }); }
    catch { res.status(503).json({ ok: false, db: false }); }
  });
  app.use("/auth", auth);
  app.use(share);
  app.use(jobs);
  app.use(updates);

  app.use(requireAuth);
  app.use(dashboard, billing, poItems, ledgerSummary, files, changePassword);
  app.get("/audit", allow(), ah(async (req, res) => {
    const q = pageQuery.parse(req.query);
    const where = typeof req.query.entity === "string" ? { entity: req.query.entity } : {};
    const [items, total] = await Promise.all([prisma.auditLog.findMany({ where, orderBy: { at: "desc" }, ...paginate(q) }), prisma.auditLog.count({ where })]);
    res.json(page(items, total, q));
  }));
  app.use("/quotations", quotations);
  app.use("/projects", projects);
  app.use("/approvals", approvals);
  app.use("/vendors", vendors);
  app.use("/purchase-orders", purchaseOrders);
  app.use("/site-reports", siteReports);
  app.use("/expenses", expenses);
  app.use("/ledger", ledger);
  app.use("/promoters", promoters);
  app.use("/compliance", compliance);
  app.use("/documents", documents);
  app.use("/users", users);
  app.use("/enquiries", enquiries);
  app.use(errorHandler);
  return app;
}
