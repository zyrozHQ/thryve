# Production

How the live copy of Thryve is hosted, deployed and released. If you run your own copy, use your own accounts, addresses and IDs.

| | |
|---|---|
| Backend | Render web service `thryve-backend` (Thryve workspace, Singapore, free plan) — https://thryve.zyrozhq.com/api, health at `/api/health` |
| Database | MongoDB Atlas (network access open to all IPs — Render's free plan has no static outbound IP) |
| Web app | Vercel project `thryve-pwa` — https://thryve-pwa.vercel.app. Connect with the production `API_KEY` |
| Images | Cloudflare R2, private bucket, presigned upload/download URLs |
| Auth | `X-API-Key` on every endpoint except `GET /api/health` |
| iOS | `Thryve` (bundle `com.dtskill.thryve.habbit.prod`, team `22G49VWYYZ`), distributed via Firebase App Distribution (project `thryve-97996`) |
| Version | **1.2.0**, git tag `v1.2.0`. Declared in the root `package.json`, `packages/shared-types/package.json`, and `apps/ios/project.yml` (`MARKETING_VERSION`); bump all three together, then tag `v<version>`. See [`CHANGELOG.md`](../CHANGELOG.md). |

## Deploying and releasing

- **Deploying the backend:** auto-deploy is **off** — push to `main`, then trigger a manual deploy of `thryve-backend` in the Render dashboard (or via the Render MCP). Env vars — `MONGODB_URI`, `API_KEY`, `ADMIN_API_KEY`, `APP_TIMEZONE`, `R2_*`, `VAPID_*`, `NODE_ENV=production` — live in the Render dashboard.
- **Deploying the web app:** for now a prebuilt upload — `nx run pwa:build && cp apps/pwa/vercel.json dist/pwa/ && cd dist/pwa && npx vercel deploy --prod` (the `.vercel/` link lives in `dist/pwa`). `apps/pwa/vercel.json` rewrites `/api/*` → `https://thryve.zyrozhq.com/api/*` (same origin, so no CORS) and everything else → `index.html`. To deploy on every push instead, connect the repo in Vercel and build from the root with `pnpm nx run pwa:build` → `dist/pwa`.
- **Web push:** the three `VAPID_*` variables are set on Render (their own key pair, not the local one; changing it means every device allows notifications again). Render's free plan sleeps, so cron-job.org calls `POST https://thryve.zyrozhq.com/api/push/dispatch` every minute — method **POST** (its default is GET, which 404s) with the `X-API-Key` header; it also keeps Render awake.
- **Photo uploads:** selfie and profile-photo uploads PUT straight to R2, so the `thryve` bucket's CORS policy allows `PUT`/`GET` with `Content-Type` from `https://thryve-pwa.vercel.app` and `http://localhost:4400`. Add any new origin (a tunnel URL, a custom domain) there; the local `thryve-local` bucket needs the same rule for local uploads.
- **Re-seeding the exercise catalog (Epic 16):** `dataset/catalog.json` is git-ignored and never deployed — the seed runs from a laptop against production, **after** the matching backend is live. Put the production `MONGODB_URI` (and `API_KEY`/`ADMIN_API_KEY` for smoke tests) in the git-ignored `apps/backend/.env.production`, then pass it per command (`MONGODB_URI=… pnpm run …`, which overrides `.env`):
  1. Back up: `mongodump --uri "$PROD_URI" --db thryve --collection exercises --out backups/exercises-<date>` (`brew install mongodb/brew/mongodb-database-tools`; `backups/` is git-ignored)
  2. `pnpm run check:exercise-refs -- --catalog` → must be `ok: true`
  3. `pnpm run seed:exercises`, then `pnpm run check:exercise-refs` → `ok: true`
  4. **Restore** if needed: `mongorestore --uri "$PROD_URI" --drop --nsInclude 'thryve.exercises' backups/exercises-<date>` — the seed writes no other collection.
  - Lyfta's terms allow personal use only and the media is © Gym visual — keep the catalog and repo private.
- **Shipping the iPhone app:** `pnpm run ios:distribute` archives `Thryve-Prod`, exports an Ad Hoc build, uploads it to Firebase and emails the testers. It needs `FIREBASE_TESTERS` in `apps/ios/.env` and a one-time `npx firebase-tools login`. Add `-- --skip-upload` to stop after the export and check signing. A new device must be registered on team `22G49VWYYZ`, then the Ad Hoc profile regenerated once from Xcode (Organizer → Distribute App → Custom → Release Testing).
- **Free-plan caveats:** the service sleeps after 15 minutes idle; the splash screen's catch-up sweep call wakes it (cold start up to ~20 s) and fills any habit days missed while it slept.
