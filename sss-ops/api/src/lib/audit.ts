import { prisma } from "./db.js";
import type { Prisma } from "@prisma/client";
type Tx = Prisma.TransactionClient | typeof prisma;
const plain = (v: unknown) => (v == null ? undefined : (JSON.parse(JSON.stringify(v)) as Prisma.InputJsonValue));
export const audit = (tx: Tx, userId: string | undefined, entity: string, entityId: string, action: string, before?: unknown, after?: unknown) =>
  tx.auditLog.create({ data: { userId, entity, entityId, action, before: plain(before), after: plain(after) } });
