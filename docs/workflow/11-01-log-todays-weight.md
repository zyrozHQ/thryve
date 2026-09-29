# 11-01 — Log Today's Weight

## What was done

**Opens and completes Epic 11 (Weight Tracking)**, a new epic added after the MVP plan at the user's request: a daily body-weight log. Spec: `docs/spec/spec.md#11-01`. The rules were the user's (one entry per day; today editable; past days locked; no future dates); from offered options the user picked a **Weight Log row → its own screen** in Settings' tools group, **kg only**, and **syncing the profile's current weight**.

**The rules are enforced by the API's shape, not just the UI.** The only write is `PUT /weight-logs/today` — idempotent, it creates today's entry or updates it in place — and no route takes a date, so a past day can't be edited and a future one can't be logged (e2e tests assert `PUT`/`POST`/`PATCH`/`DELETE` on a dated path all 404). `date` (server-local `YYYY-MM-DD`, the same convention as habits and workouts) has a unique index, so a day can never hold two entries. `GET /weight-logs` returns every entry newest first. Each log also upserts the profile's `currentWeightKg` (`ProfileModule` now exports `ProfileRepository` for this), leaving the rest of the baseline untouched.

**iOS:** a **Weight Log** row joins Exercise Planner and Workout Diary in Settings' tools group. The Weight Log screen has a TODAY card — a kg field with LOG when nothing's logged today; the logged value with EDIT once it is (SAVE / CANCEL while editing, the field prefilled) — and a read-only HISTORY list of past entries (newest first, empty state "No past entries yet."). Input is validated before any request (above 0, up to 500; a decimal comma is accepted); a failed save keeps the typed value. No reference design existed, so it follows Settings' own card/row styling.

## Affected files

- `apps/backend/src/modules/weight-logs/` — new module: `schemas/weight-log.schema.ts` (unique `date`), `dto/log-weight.dto.ts` (positive, ≤ 500), `dto/weight-log-response.dto.ts`, `weight-logs.repository.ts` (list newest first, upsert by date), `weight-logs.service.ts` (today-only + profile sync), `weight-logs.controller.ts`, `weight-logs.module.ts`.
- `apps/backend/src/modules/profile/profile.module.ts` — exports `ProfileRepository`.
- `apps/backend/src/app.module.ts` — registers `WeightLogsModule`.
- `apps/backend/test/weight-logs.e2e-spec.ts` — new, 14 tests.
- `apps/ios/Thryve/Models/WeightLog.swift`, `apps/ios/Thryve/Data/Repositories/WeightLogRepository.swift`, `apps/ios/Thryve/Features/Progress/WeightLogViewModel.swift`, `apps/ios/Thryve/Features/Progress/WeightLogView.swift` — new.
- `apps/ios/Thryve/Core/Networking/Endpoint.swift` — `.weightLogs`, `.logTodayWeight`.
- `apps/ios/Thryve/Features/Progress/ProgressTabViewModel.swift` (`SettingsRoute.weightLog`), `ProgressTabView.swift` (row + destination), `apps/ios/Thryve/Core/Navigation/AppRootNavigation.swift`, `apps/ios/Thryve/App/AppRootView.swift`, `apps/ios/Thryve/App/AppEnvironment.swift` — wiring.
- `apps/ios/ThryveTests/WeightLogViewModelTests.swift` — new, 9 tests.
- Docs: `docs/plan/epics/epic-11-weight-tracking.md`, `docs/plan/stories/story-11-01-log-todays-weight.md` (new), `docs/spec/spec.md` (section 11-01), `docs/spec/idea.md`, `docs/plan/todo.md`.

## Changelog

- Spec, epic and story written from the user's rules and picks
- Backend e2e written first — red (10 failing; the 4 "no dated route" checks passed from the start and now guard the module), then `WeightLogsModule` to green
- iOS view-model tests written first — red (`WeightLog` missing), then model/repository/view model/screen to green
- Live-verified by the user on a physical iPhone

## Tests

- Backend: `181/181` e2e (14 new: empty list; log today; re-log updates in place (one document); history newest first and past untouched; no `PUT`/`POST`/`PATCH`/`DELETE` route for a dated path; profile's current weight synced, other baseline fields kept; 400 for missing / zero / negative / 501 / non-numeric) + unit, lint, build green. The first run hit the known `MongoMemoryServer` startup flake; the re-run passed.
- iOS: `220/220` on a physical device (up from 211) — 9 new `WeightLogViewModelTests`: today split from history; entry field when nothing logged; logging saves; editing prefills and replaces; cancel keeps the saved value; decimal comma accepted; invalid values rejected without a request; failed save keeps input; failed load shows an error.

## Follow-ups

- **Dashboard weight trend** — the reason for logging; a later Epic 11 story once designed.
- **Test-suite flake:** `MongoMemoryServer` startup now fails the first backend e2e run almost every time (whole suites, no individual test). Fix: one shared in-memory server via Jest `globalSetup` instead of one per spec file.
- "Today" is the server's local date; fine while the backend runs in the user's timezone, worth revisiting when it moves to the VPS.
