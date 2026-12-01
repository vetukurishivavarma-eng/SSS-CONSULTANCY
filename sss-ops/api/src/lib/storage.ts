import { GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import crypto from "node:crypto";
import { env } from "./env.js";

const s3 = new S3Client({
  region: env.S3_REGION,
  endpoint: env.S3_ENDPOINT || undefined,
  forcePathStyle: !!env.S3_ENDPOINT,
  credentials: env.S3_ACCESS_KEY_ID ? { accessKeyId: env.S3_ACCESS_KEY_ID, secretAccessKey: env.S3_SECRET_ACCESS_KEY ?? "" } : undefined,
});

export async function putFile(buf: Buffer, mime: string, prefix: string) {
  const ext = mime.split("/")[1]?.replace(/[^a-z0-9]/gi, "") || "bin";
  const key = `${prefix}/${new Date().toISOString().slice(0, 7)}/${crypto.randomUUID()}.${ext}`;
  await s3.send(new PutObjectCommand({ Bucket: env.S3_BUCKET, Key: key, Body: buf, ContentType: mime, ServerSideEncryption: env.S3_ENDPOINT ? undefined : "AES256" }));
  return key;
}
export const fileUrl = (key: string, seconds = 3600) =>
  getSignedUrl(s3, new GetObjectCommand({ Bucket: env.S3_BUCKET, Key: key }), { expiresIn: seconds });
