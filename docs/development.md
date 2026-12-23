# Development guide

Follow [Run it locally](../README.md#run-it-locally) first. Run all commands from the repo root.

## Web app

The web app has the iPhone app's five tabs, except for Apple Health and free-text food logging. Food is picked from the food table instead.

- **API key:** entered once per device and kept in that browser. It is never part of the app's code.
- **Different backend:** set `THRYVE_API`, for example `THRYVE_API=https://your-backend.example.com pnpm nx serve pwa`.
- **Build:** `pnpm nx run pwa:build` writes to `dist/pwa`.

### On your phone

Installing the app and getting reminders both need HTTPS.

1. Forward port **4400** through an HTTPS dev tunnel. VS Code dev tunnels, ngrok and Cloudflare Tunnel addresses are already allowed in `apps/pwa/vite.config.ts`.
2. Open the tunnel's address on your phone.
3. On an iPhone, tap Share, then **Add to Home Screen**, and open Thryve from there. Reminders need iOS 16.4 or newer.

A tunnel makes your local app reachable from the internet, so set an `API_KEY` first.

### Reminders

Generate a key pair:

```bash
node -e "console.log(require('web-push').generateVAPIDKeys())"
```

Put the keys in `VAPID_PUBLIC_KEY` and `VAPID_PRIVATE_KEY` in `apps/backend/.env`, set `VAPID_SUBJECT` to a `mailto:` or `https:` contact address, and restart the backend. Then allow notifications in the app under Settings › Notifications.

Thryve reminds you about habits, your weigh-in (06:30 on your weigh-in day) and, if you turn them on, meals (10 minutes before). The backend sends whatever is due each minute through `POST /api/push/dispatch`.

### Photos

Selfies and profile photos need a private Cloudflare R2 bucket. Fill in the `R2_*` settings in `apps/backend/.env`. The bucket's CORS policy must allow `PUT` and `GET` with the `Content-Type` header from every address you open the app at, such as `http://localhost:4400`.

## Admin app

```bash
pnpm nx serve admin
```

Open http://localhost:4300, choose **Local** or **Production**, and sign in with that backend's `ADMIN_API_KEY`. Production shows a red banner. Keys are kept separately and only in that browser tab.

To change where they point, set `ADMIN_LOCAL_API` or `ADMIN_PRODUCTION_API`.

The admin app is never hosted. It manages exercises, foods, workout and diet plans, food rules, habits and goals.

## iPhone app

You'll need a Mac with Xcode, [XcodeGen](https://github.com/yonaskolb/XcodeGen), a connected iPhone, and a paid Apple Developer team for Apple Health. This project always runs on a real iPhone, never the simulator.

1. Copy `apps/ios/.env.example` to `apps/ios/.env`.
2. Set `API_BASE_URL` to an HTTPS address that reaches your backend on port 3000, such as a dev tunnel. Keep the `/api/` ending.
3. Set `API_KEY` to match the backend.
4. In `apps/ios/project.yml`, replace every `DEVELOPMENT_TEAM` and bundle ID with your own.
5. Connect and unlock the iPhone, then run:

```bash
pnpm run ios:run
```

This builds, installs and opens the app, then shows its logs. Press Ctrl+C to stop.

To use Xcode instead, run `pnpm run ios:generate` and open `apps/ios/Thryve.xcodeproj`. Run it again whenever `.env` changes. Signing and device problems are covered in the iOS section of [`AGENTS.md`](../AGENTS.md).

## Tests

| What | Command |
|---|---|
| Backend unit tests | `pnpm nx test backend` |
| Backend end-to-end tests | `pnpm nx run backend:test-e2e` |
| Web app | `pnpm nx test pwa` |
| Admin app | `pnpm nx test admin` |

The end-to-end tests start their own in-memory MongoDB, so they never touch your database. Some of them read `dataset/catalog.json` and fail without it.

## Exercise data

`pnpm run seed:exercises` loads `dataset/catalog.json`. It's safe to run again: custom exercises, fields edited in the admin app, and exercises hidden there are all kept.

There are two versions of the data:

- **Original:** `dataset/massaged_excersise.json`, 5,125 exercises, tracked in this repo.
- **Rebuilt:** 5,735 exercises (4,618 visible) with instructions and tips, merged from Lyfta's library. The catalog and the scripts that build it aren't in the repo. See the [16-01 log](workflow/16-01-lyfta-catalog-converter.md).

Lyfta's terms allow personal use only, and the media is © Gym visual. Keep both versions out of anything public.

`pnpm run seed:foods` loads the food table from `dataset/diet/foods.json`, which isn't in the repo either because one of its sources has no stated licence.

Before replacing a catalog you already use, check that saved plans still point to real exercises:

```bash
pnpm run check:exercise-refs -- --catalog
```

### Fill in missing images and videos

These commands use the database in `apps/backend/.env`.

1. List the exercises with something missing:

```bash
pnpm nx run backend:media-report --out=media-report.csv
```

2. Fill in the `imageUrl` and `videoUrl` columns with direct HTTPS links to images or `.mp4` files.
3. Check the links without saving anything:

```bash
pnpm nx run backend:media-import --file=media-report.csv --dry-run
```

4. Save the valid ones as suggestions:

```bash
pnpm nx run backend:media-import --file=media-report.csv
```

5. Approve or reject them on the admin app's **Media suggestions** page. Exercises don't change until you approve.
