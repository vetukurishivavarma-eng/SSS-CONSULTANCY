# SSS Ops

Internal app for Sahasra Siva Sai Consultancy Pvt Ltd. `api/`: Express + Prisma + Postgres. `app/`: Expo (Android).

## API locally
1. `cd api && cp .env.example .env`. Set `DATABASE_URL`, `JWT_SECRET`, `JWT_REFRESH_SECRET` (32+ chars each),
   and `ENCRYPTION_KEY` (`openssl rand -base64 32`). Keep it safe: losing it makes PAN/Aadhaar/bank fields unreadable.
2. Storage: `STORAGE_DRIVER=gdrive` + `GOOGLE_CLIENT_ID/SECRET/REFRESH_TOKEN` (OAuth, `drive` scope) and `GDRIVE_FOLDER_ID`,
   or `s3` + `S3_ENDPOINT/BUCKET/ACCESS_KEY_ID/SECRET_ACCESS_KEY` (R2, B2, AWS).
3. `npm ci && npx prisma migrate dev && npm run db:seed && npm run dev` → http://localhost:4000/health
4. Seed logins: director@ / engineer@ / accounts@example.com, password `ChangeMe@123` (or `SEED_PASSWORD`). Change them.
5. `npm test` runs the Vitest suites.

## Deploy API (Render)
Live: https://sss-ops-api-9w1u.onrender.com (free plan, Blueprint `sss-ops/render.yaml`). Set `DATABASE_URL` (e.g. Neon) and
the Google vars on the service's Environment page. Optional daily push: POST `/jobs/reminders` with header `x-job-secret`.

## App
1. `cd app && npm ci`. `expo.extra.apiUrl` in `app.json` is the API URL (also editable in the app's Settings).
2. APK: `eas build -p android --profile preview` (Expo account), or locally with Android SDK + keystore:
   `SSS_KEYSTORE=... SSS_KEYSTORE_PASSWORD=... sh scripts/build-apk.sh`. Keep the keystore: updates must be signed with it.
3. Over-the-air updates (JS/UI changes, no reinstall): `sh scripts/publish-update.sh`, then commit `api/updates` and push.
   The API serves it at `/updates/manifest`; phones fetch it on next open. Native changes: bump `version`, build a new APK.
4. Compliance reminders (7/3/1 days) run as local notifications; server push needs FCM credentials.
