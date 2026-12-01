import crypto from "node:crypto";
import { env } from "./env.js";
const key = () => Buffer.from(env.ENCRYPTION_KEY, "base64");

export function encrypt(plain: string): string {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv("aes-256-gcm", key(), iv);
  const data = Buffer.concat([c.update(plain, "utf8"), c.final()]);
  return ["v1", iv.toString("base64"), c.getAuthTag().toString("base64"), data.toString("base64")].join(":");
}
export function decrypt(enc: string): string {
  const [, iv, tag, data] = enc.split(":");
  const d = crypto.createDecipheriv("aes-256-gcm", key(), Buffer.from(iv, "base64"));
  d.setAuthTag(Buffer.from(tag, "base64"));
  return Buffer.concat([d.update(Buffer.from(data, "base64")), d.final()]).toString("utf8");
}
export const mask = (enc?: string | null) => {
  if (!enc) return null;
  const v = decrypt(enc);
  return "•".repeat(Math.max(0, v.length - 4)) + v.slice(-4);
};
export const sha256 = (v: string) => crypto.createHash("sha256").update(v).digest("hex");
export const randomToken = () => crypto.randomBytes(32).toString("base64url");
