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
1. `cd app && npm ci`. Set `expo.extra.apiUrl` in `app.json` to your API URL (it can also be changed in the app's Settings).
2. `npx expo start` for development (needs a development build for camera/SQLite: `npx expo run:android`).
3. APK: `npm i -g eas-cli && eas login && eas init`, then `eas build -p android --profile preview`.
   EAS prints a download link for the `.apk`; install it on Android phones.
4. Server push needs FCM credentials in EAS (`eas credentials`). Compliance reminders (7/3/1 days) also run as local
   notifications on Director/Accounts phones without it.
