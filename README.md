# SSS Consultancy website

Next.js 15 · Tailwind v4 · Postgres/Drizzle · Auth.js · Resend.

## Local setup
1. `cp .env.example .env` and fill values (`AUTH_SECRET`: `openssl rand -base64 32`).
2. Admin password hash: `node -e "console.log(require('bcryptjs').hashSync('your-pw',12))"` → `ADMIN_PASSWORD_HASH` (escape `$` as `\$` in .env).
3. `npm ci && npm run db:migrate && npm run db:seed`
4. `npm run dev` → http://localhost:3000, admin at `/admin`.
5. `npm test` runs the enquiry API/validation tests.

## Schema changes
Edit `src/db/schema.ts`, then `npm run db:generate` and commit the new file in `drizzle/`.

## Deploy (Render)
1. Push to GitHub, then Render → New → Blueprint → pick this repo (uses `render.yaml`: web service + Postgres).
2. Fill the `sync: false` env vars (SITE_URL = your Render/custom URL).
3. Deploys run migrations and the (idempotent) seed on start. Health: `/api/health`.
4. Email: verify your domain in Resend and set `EMAIL_FROM` to an address on it.

## Content rules
Projects seed as "[Project name]" placeholders with status "Upcoming". Mark a project Completed only once awarded
and delivered. Only public business facts on the site: no PAN, Aadhaar, bank, loan/financial data or directors' personal data.
