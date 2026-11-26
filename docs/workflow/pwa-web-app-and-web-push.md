# PWA — Web App & Web Push

> **Status:** built in one go 2026-11-26 at the owner's request (outside the epic plan), committed in `51a6da8`, deployed to production the same day and **live-verified by the owner on the iPhone**: the app loads and works against production, a test push arrives on the installed Home Screen app, cron-job.org dispatch returns `{"sent":0}`, and a profile-photo upload works.

## What was done
- **Why:** the iPhone app needs a paid signing team and a device run for every change; a web app the owner can install from Safari gives the same app everywhere, with reminders, from one deploy.
- **Web app (`apps/pwa`):** React 19 + Vite + React Router 7 + TanStack Query, plain CSS from `docs/spec/design-system.md` (same fonts, colours, logo, layouts), mobile-first (safe areas, 44 px+ targets, bottom sheets, no horizontal scroll at 360–390 px). All five tabs: Workout (weight trend with goal line, week strip, day card, daily habits, today's and past/future day workouts, done marks, selfie, complete, date planner with add / swap / edit / delete / recurring / move / reset), Habits (grouped list, full form), Diet (any date, totals, prep notes, log as planned or pick foods from the food table, extras, rules), Library (search, body-part chips, infinite list, detail with looping video and related, doubles as the planner's picker), Progress/Settings (profile name and photo, baseline, weekly planner with clone, diary, weight log with waist, notifications). Splash → one-time **Connect** screen (API key kept in that browser only, never bundled; a 401 sends you back) → onboarding → tabs. Installable: manifest, icons, hand-written `sw.js` (network-first, push and notification-click).
- **Left out:** Apple Health (stat cards, steps auto-tick) and free-text food logging (needs Apple's on-device model); food is picked from the food table instead.
- **Web Push (backend `modules/push`):** VAPID subscriptions per device (with meal / weigh-in preferences); a pure `dueReminders()` builds habit reminders (same text and lead time as the iPhone's), the 06:30 weigh-in reminder on the goal's weigh-in day, and opt-in meal reminders 10 min before each meal; `POST /push/dispatch` sends what fell due since the last run (at most 15 min back), claims each reminder in `push_sent` (unique key, 3-day TTL) so it goes out once, and drops subscriptions the push service reports gone (404/410); `POST /push/test`; an `@Interval` scheduler runs it every minute while the server is awake.
- **Production:** Vercel project `thryve-pwa` (https://thryve-pwa.vercel.app, prebuilt upload of `dist/pwa`, `/api/*` rewritten to `https://thryve.zyrozhq.com/api/*` so no CORS); `dev` fast-forwarded to `main` and deployed on Render with a production VAPID key pair; cron-job.org calls dispatch every minute (POST, `X-API-Key`), which also keeps Render's free plan awake; R2 bucket `thryve` CORS allows PUT/GET from the web app and `localhost:4400`; production food table seeded (`pnpm run seed:foods`, 72 foods).

## Affected files
- `apps/pwa/` — new app: `project.json` (serve / build / preview / test / typecheck), `vite.config.ts` (port 4400, `/api` proxy, tunnel hosts), `index.html`, `vercel.json`, `public/` (manifest, `sw.js`, fonts, logo, hero image, icons), `src/core/` (API client, endpoints, types, dates, domain, push, image, storage), `src/components/`, `src/features/*`, `src/styles/theme.css`, tests in `src/core/domain.test.ts`, `src/features/flows.test.tsx`, `src/test/`
- `apps/backend/src/modules/push/` — `push-reminders.ts` (+ spec), `push-sender.ts`, `push.service.ts`, `push.controller.ts`, `push.module.ts`, `schemas/push.schemas.ts`, `dto/push.dto.ts`
- `apps/backend/test/push.e2e-spec.ts` — 8 cases with a fake sender
- `apps/backend/src/app.module.ts`, `core/config/configuration.ts`, `core/config/validation.schema.ts`, `.env.example` — `VAPID_*` (optional)
- `package.json`, `pnpm-lock.yaml` — `web-push` 3.6.7, `@types/web-push`
- `README.md` — tech stack, project structure, "Web app — PWA" section with the production setup

## Changelog
- 2026-11-26 — PWA and push module built; week strip fitted to 7 days at 390 px; avatar falls back to the person icon when the photo fails; `@IsDefined` on subscription keys (a keyless subscription was accepted).
- 2026-11-26 — committed `51a6da8`, deployed to Vercel; `main` fast-forwarded to `dev` and deployed on Render (`dep-dc43m1u1egvs73f8c9dg`) with VAPID variables; cron-job.org set to POST (GET 404s); production foods seeded; R2 CORS added; owner verified app, push, cron and uploads.

## Tests
- PWA 14/14 (Vitest + RTL), typecheck clean, build 123 KB gzipped JS; Puppeteer pass over all routes at 390 and 360 px: no horizontal overflow, no console errors.
- Backend e2e 471/471 (+8), unit 81/81 (+6); admin 98/98.

## Follow-ups
- Vercel deploys are manual (`nx run pwa:build`, copy `vercel.json`, `vercel deploy --prod` from `dist/pwa`); connect the repo in Vercel to deploy on every push.
- `PRODUCTION_ADMIN_API_KEY` isn't in `apps/backend/.env` (admin calls fall back to `PRODUCTION_API_KEY`, which production currently accepts).
- The release went to `main` by fast-forward, not a PR, and without a version bump or changelog entry; later releases go through a PR.
- Free-text food logging on the web needs a replacement (the owner will decide).
