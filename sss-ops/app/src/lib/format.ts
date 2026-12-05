export const inr = (v: unknown) => "₹" + Number(v ?? 0).toLocaleString("en-IN", { maximumFractionDigits: 2 });
export const lakh = (v: unknown) => { const n = Number(v ?? 0); return n >= 1e7 ? `₹${(n / 1e7).toFixed(2)} Cr` : n >= 1e5 ? `₹${(n / 1e5).toFixed(2)} L` : inr(n); };
export const date = (v: unknown) => (v ? new Date(v as string).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—");
export const isoDay = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
/** Digits for wa.me / tel: links; a bare 10-digit Indian mobile gets the 91 country code. */
export const waNumber = (phone: string) => { const d = String(phone ?? "").replace(/\D/g, "").replace(/^0+/, ""); return d.length === 10 ? `91${d}` : d; };
