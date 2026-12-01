export const r2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
export const gstOf = (amount: number, rate = 18) => r2((amount * rate) / 100);
export const withGst = (amount: number, rate = 18) => ({ amount: r2(amount), gst: gstOf(amount, rate), total: r2(amount + gstOf(amount, rate)) });
export const num = (v: unknown) => Number(v ?? 0);
export const DAY = 86_400_000;
export const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
export const daysBetween = (from: Date, to: Date) => Math.round((startOfDay(to).getTime() - startOfDay(from).getTime()) / DAY);
export const addDays = (d: Date, n: number) => new Date(d.getTime() + n * DAY);
