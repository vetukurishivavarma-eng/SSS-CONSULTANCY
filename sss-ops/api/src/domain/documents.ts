import crypto from "node:crypto";
export function signShare(id: string, expires: number, secret: string) {
  const sig = crypto.createHmac("sha256", secret).update(`${id}.${expires}`).digest("base64url");
  return `${id}.${expires}.${sig}`;
}
export function verifyShare(token: string, secret: string, now = Date.now()) {
  const [id, exp, sig] = token.split(".");
  if (!id || !exp || !sig) return null;
  const good = signShare(id, Number(exp), secret).split(".")[2];
  if (sig.length !== good.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(good))) return null;
  return Number(exp) < now ? null : id;
}
