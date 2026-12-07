# SSS Consultancy site – progress

## RESUME HERE (2026-12-01)
- LIVE: https://sss-consultancy.onrender.com (Render "Appilication Dev", free web srv-dc752ldg1s2s73ah6c10, Singapore)
- DB: Render free Postgres sss-db (dpg-dc752915efls73f9pot0-a) - EXPIRES 2026-12-31 (free tier). Upgrade or move to Neon before then.
- Admin: /admin/login, credentials in ~/sss-admin-login.txt (not in repo).
- Not set yet: RESEND_API_KEY / EMAIL_FROM / OWNER_EMAIL (enquiries are stored but no email), PUBLIC_PHONE / PUBLIC_EMAIL.
- Projects = 3 "[Project name]" placeholders (status Upcoming). Replace via admin.
- Free tier sleeps after 15 min idle (first load ~50 s).

# SSS Ops (internal app) – progress

## RESUME HERE (2026-12-01)
- Code: `sss-ops/api` (Express/Prisma, 32 Vitest tests pass) and `sss-ops/app` (Expo SDK 58, RN 0.88). README: `sss-ops/README.md`.
- API LIVE: https://sss-ops-api-9w1u.onrender.com (free web srv-dc7brk6tlv9c73e0h0ig, Blueprint exs-dc7bpvp5efls73fsrddg,
  `sss-ops/render.yaml`, auto-deploys from main). Shares website DB sss-db, tables in schema `ops` (DB_SCHEMA=ops).
- Logins seeded (director@/engineer@/accounts@example.com); password = SEED_PASSWORD env var on the Render service.
  Replace with real users. Seed placeholder data is marked with [brackets].
- ENCRYPTION_KEY is set on Render (also given to the owner). Losing it = PAN/Aadhaar/bank fields unreadable.
- Storage: STORAGE_DRIVER=gdrive; GOOGLE_CLIENT_ID/SECRET/REFRESH_TOKEN + GDRIVE_FOLDER_ID still EMPTY -> uploads fail until set.
- OTA updates: API serves expo-updates protocol at /updates/manifest from `sss-ops/api/updates/<version>/<timestamp>`.
  Publish: `cd sss-ops/app && sh scripts/publish-update.sh`, commit `sss-ops/api/updates`, push. runtimeVersion = app version (1.0.0).

## APK 1.0.0 BUILT (2026-12-02, Windows laptop)
- APK on GitHub release ops-v1.0.0 (56 MB) + Downloads/sss-ops-1.0.0-small.apk (29 MB, compressed native libs, same key/vc1).
- NEW release key made locally (no earlier key existed on this machine; no APK had been installed): C:/Users/Shiva/sss-ops-keystore
  (sss-ops.keystore + env.txt with password, alias sss-ops). NOT in git. BACK IT UP: every future APK must use it.
- Rebuild: `set -a; . ~/sss-ops-keystore/env.txt; set +a; cd sss-ops/app && sh scripts/build-apk.sh` (1 worker, phone ABIs only:
  laptop has 7.8 GB RAM and parallel builds get killed). If kspReleaseKotlin fails after an interrupted build:
  delete node_modules/expo-updates/android/build and rerun.
- Updates from now on = OTA (scripts/publish-update.sh, commit sss-ops/api/updates, push). New APK only for native changes
  (new native module/permission/Expo SDK) -> bump app.json version + versionCode (runtimeVersion follows version).

## 2026-12-05: UI redesign + logo, APK 1.0.1 (vc2)
- Root cause of "only one screen": tab bar had a fixed height, so on edge-to-edge Android it sat under the system nav buttons. Fixed in (tabs)/_layout.tsx.
- New look matches the website: paper #F7F5F0 / navy #14213D / saffron #E8A33D, Space Grotesk headings + Inter body (@expo-google-fonts, JS-only).
  Shared pieces in components/ui.tsx (Panel, ListRow, Tone pill, SectionHeader, EmptyState). Dashboard hero, quick actions, grouped More, card lists.
- Paper TextInput labels vanish if bodyLarge uses a custom font -> left on system font (see theme.ts ponytail note).
- Fixed DateField rendering "" as a stray text node (would error on device).
- Logo: original track-to-horizon mark, drawn by scripts/make-icons.py (regenerates all icons + assets/logo-512.png).
- Previewed via Expo web with temporary *.web.ts mocks (deleted); web deps NOT kept. Device test still pending.

## 2026-12-05 (later): staff accounts + OTA actually working
- API /users (director only: list/add/edit role/reset password/deactivate; no self-demote/self-deactivate; deactivated email is reactivated) and /me/password. 38 tests.
- App: More -> Staff accounts (generic resource "users"), Settings -> Change password. Shipped as OTA 1.0.1 (update bece9451...).
- OTA had NEVER worked before: (1) sss-ops/.gitignore "android" swallowed updates/*/_expo/static/js/android (now app/android);
  (2) metadata.json from a Windows export has assets\<hash> paths (server now normalises). Verified manifest + bundle download live.
- Hierarchy: DIRECTOR > (ACCOUNTS, ENGINEER). Director = everything incl. accounts. Accounts = money + compliance. Engineer = site work, no money figures.

- OTA CONFIRMED ON DEVICE 2026-12-05: user received updates; top UpdateBanner (expo-updates useUpdates: % then "tap to restart") and
  "Starting the server..." Loading screen shipped. Server logs every check as "[ota] rv=... -> manifest/noUpdate" (Render app logs).

## 2026-12-05 (evening): logo, enquiries, WhatsApp
- Logo = company round SSS logo (sss-ops/app/assets/brand/sss-logo-source.jpg); make-icons.py builds app + website icons from it.
- Website contact from visiting card: office address, +91 63004 28604, sahasrashivasaic@gmail.com. The card's SECOND number is personal: never use it.
- Website: Enquire on WhatsApp (contact + floating), wa.me/916300428604.
- Enquiries saved in public.enquiries; no email alert (RESEND_API_KEY/OWNER_EMAIL unset). SSS Ops now has Website enquiries (director+accounts).
- APK 1.0.2/vc3 released (ops-v1.0.2), runtimeVersion PINNED to "1.0.1" so OTA reaches 1.0.1 and 1.0.2.

## 2026-12-07: blank screen after sign-out fixed (OTA, confirmed on device)
- Cause: on sign-out the tab screens rendered once more with user = null and crashed on `user!.role` -> no error boundary -> blank app.
- Fix (_layout.tsx): app screens inside `Stack.Protected guard={!!user}`, login inside `guard={!user}`, settings open to both
  (the login screen's settings button used to bounce back to login). Role text null-safe on Dashboard/More.
- Root `ErrorBoundary` export: any render crash shows "Something went wrong" with Try again / Restart app / Sign out, never a blank screen.
- OTA missed when the free server is asleep: the launch check gives up after 3 s, wake-up takes ~30-60 s (no "[ota]" log line at all).
  UpdateBanner now re-checks 20 s, 60 s, 2 min after open and on every return to the app. Shipped as OTA 1.0.1/1796627010519.

## Later
- sss-db (website + SSS Ops) EXPIRES 2026-12-31: upgrade on Render or move both to Neon.
- Server push needs FCM credentials; local 7/3/1-day compliance reminders already work. No cron on free plan.
- No in-app user management yet. Telugu strings need a native-speaker review.
