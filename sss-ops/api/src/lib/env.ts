import { z } from "zod";
const schema = z.object({
  DATABASE_URL: z.string().min(1),
  JWT_SECRET: z.string().min(32),
  JWT_REFRESH_SECRET: z.string().min(32),
  ENCRYPTION_KEY: z.string().refine((v) => Buffer.from(v, "base64").length === 32, "ENCRYPTION_KEY must be 32 bytes base64"),
  S3_ENDPOINT: z.string().optional(),
  S3_REGION: z.string().default("auto"),
  S3_BUCKET: z.string().default("sss-ops"),
  S3_ACCESS_KEY_ID: z.string().optional(),
  S3_SECRET_ACCESS_KEY: z.string().optional(),
  STORAGE_DRIVER: z.enum(["s3", "gdrive"]).default("s3"),
  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),
  GOOGLE_REFRESH_TOKEN: z.string().optional(),
  GDRIVE_FOLDER_ID: z.string().optional(),
  DB_SCHEMA: z.string().optional(),
  JOB_SECRET: z.string().default(""),
  PUBLIC_API_URL: z.string().default("http://localhost:4000"),
  PORT: z.coerce.number().default(4000),
});
export const env = schema.parse(process.env);
