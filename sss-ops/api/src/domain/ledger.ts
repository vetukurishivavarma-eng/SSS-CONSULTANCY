import { z } from "zod";
import { num, r2 } from "./money.js";
export const PROMOTER_TAGS = ["SALARY", "LOAN", "REIMBURSEMENT"] as const;
export const promoterRule = <T extends z.ZodTypeAny>(s: T) =>
  s.superRefine((v: any, ctx) => {
    if (v.party === "PROMOTER") {
      if (!v.promoterId) ctx.addIssue({ code: "custom", path: ["promoterId"], message: "Promoter is required" });
      if (!v.promoterTag) ctx.addIssue({ code: "custom", path: ["promoterTag"], message: "Tag Salary, Loan or Reimbursement is required for promoter payments" });
    } else if (v.party === "COMPANY" && v.promoterTag) {
      ctx.addIssue({ code: "custom", path: ["promoterTag"], message: "Only promoter payments carry a tag" });
    }
  });
type E = { direction: string; amount: unknown; party: string; promoterTag?: string | null };
export function ledgerView(entries: E[]) {
  const sum = (f: (e: E) => boolean) => r2(entries.filter(f).reduce((s, e) => s + num(e.amount), 0));
  const co = (d: string) => sum((e) => e.party === "COMPANY" && e.direction === d);
  const pr = (tag: string, d: string) => sum((e) => e.party === "PROMOTER" && e.promoterTag === tag && e.direction === d);
  return {
    company: { in: co("IN"), out: co("OUT"), net: r2(co("IN") - co("OUT")) },
    promoter: {
      salaryPaid: pr("SALARY", "OUT"),
      reimbursed: pr("REIMBURSEMENT", "OUT"),
      loanFromPromoter: pr("LOAN", "IN"),
      loanRepaid: pr("LOAN", "OUT"),
      loanOutstanding: r2(pr("LOAN", "IN") - pr("LOAN", "OUT")),
    },
  };
}
