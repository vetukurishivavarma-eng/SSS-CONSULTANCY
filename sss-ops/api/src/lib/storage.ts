import { GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import crypto from "node:crypto";
import { Readable } from "node:stream";
import { env } from "./env.js";
import { signShare } from "../domain/documents.js";

const s3 = new S3Client({
  region: env.S3_REGION,
  endpoint: env.S3_ENDPOINT || undefined,
  forcePathStyle: !!env.S3_ENDPOINT,
  credentials: env.S3_ACCESS_KEY_ID ? { accessKeyId: env.S3_ACCESS_KEY_ID, secretAccessKey: env.S3_SECRET_ACCESS_KEY ?? "" } : undefined,
});
export const driver = () => (env.STORAGE_DRIVER === "gdrive" ? "gdrive" : "s3");

let token: { value: string; exp: number } | null = null;
async function driveToken() {
  if (token && token.exp > Date.now() + 60_000) return token.value;
  const res = await fetch("https://oauth2.googleapis.com/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: env.GOOGLE_CLIENT_ID ?? "", client_secret: env.GOOGLE_CLIENT_SECRET ?? "", refresh_token: env.GOOGLE_REFRESH_TOKEN ?? "", grant_type: "refresh_token" }) });
  if (!res.ok) throw new Error(`Google auth failed: ${res.status}`);
  const j = (await res.json()) as { access_token: string; expires_in: number };
  token = { value: j.access_token, exp: Date.now() + j.expires_in * 1000 };
  return token.value;
}

async function drivePut(buf: Buffer, mime: string, name: string) {
  const boundary = crypto.randomUUID();
  const meta = JSON.stringify({ name, parents: env.GDRIVE_FOLDER_ID ? [env.GDRIVE_FOLDER_ID] : undefined, mimeType: mime });
  const body = Buffer.concat([
    Buffer.from(`--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${meta}\r\n--${boundary}\r\nContent-Type: ${mime}\r\n\r\n`),
    buf, Buffer.from(`\r\n--${boundary}--`),
  ]);
  const res = await fetch("https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id", {
    method: "POST", headers: { Authorization: `Bearer ${await driveToken()}`, "Content-Type": `multipart/related; boundary=${boundary}` }, body });
  if (!res.ok) throw new Error(`Drive upload failed: ${res.status}`);
  return ((await res.json()) as { id: string }).id;
}

export async function putFile(buf: Buffer, mime: string, prefix: string) {
  const ext = mime.split("/")[1]?.replace(/[^a-z0-9]/gi, "") || "bin";
  const name = `${crypto.randomUUID()}.${ext}`;
  if (driver() === "gdrive") return `${prefix}/gd/${await drivePut(buf, mime, `${prefix}-${name}`)}`;
  const key = `${prefix}/${new Date().toISOString().slice(0, 7)}/${name}`;
  await s3.send(new PutObjectCommand({ Bucket: env.S3_BUCKET, Key: key, Body: buf, ContentType: mime, ServerSideEncryption: env.S3_ENDPOINT ? undefined : "AES256" }));
  return key;
}

const fileSecret = () => `${env.JWT_SECRET}:files`;
export const fileUrl = async (key: string, seconds = 3600) =>
  key.includes("/gd/")
    ? `${env.PUBLIC_API_URL}/raw/${signShare(Buffer.from(key).toString("base64url"), Date.now() + seconds * 1000, fileSecret())}`
    : getSignedUrl(s3, new GetObjectCommand({ Bucket: env.S3_BUCKET, Key: key }), { expiresIn: seconds });
export const rawSecret = fileSecret;

export async function streamDrive(key: string) {
  const id = key.split("/gd/")[1];
  if (!id || !/^[A-Za-z0-9_-]+$/.test(id)) throw new Error("Bad key");
  const res = await fetch(`https://www.googleapis.com/drive/v3/files/${id}?alt=media`, { headers: { Authorization: `Bearer ${await driveToken()}` } });
  if (!res.ok || !res.body) throw new Error(`Drive download failed: ${res.status}`);
  return { type: res.headers.get("content-type") ?? "application/octet-stream", body: Readable.fromWeb(res.body as any) };
}
