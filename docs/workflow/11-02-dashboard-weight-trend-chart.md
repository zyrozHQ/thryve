# 11-02 — Dashboard Weight Trend Chart

## What was done

**Completes Epic 11 (Weight Tracking).** The user asked for "a full width chart next to the Apple Health data, last 7 days, option for 30 days max, line chart". Spec: `docs/spec/spec.md#11-02`. From offered options the user picked: **connect logged days** (skip unlogged ones), and a header with the **latest weight + change over the range**, with the card **tapping into the Weight Log**.

**The Weight card** sits full width directly below the Apple Health cards, in their style. Header: WEIGHT, the latest weight (large cyan), and the change over the range (latest − earliest, e.g. −1.2 kg; neutral colour because whether down is good depends on the goal; hidden with fewer than two points). A **7D / 30D** toggle (7 by default). The chart is Swift Charts — a monotone cyan `LineMark` plus a `PointMark` per logged day; the x-axis always spans the whole range (weekday letters for 7D, weekly dates for 30D) and the y-axis is padded around the data. With nothing in the range: "Log your weight to see your trend".

**Navigation without swallowing the toggle:** the first build wrapped the whole card in a `NavigationLink`, which would have made the 7D / 30D buttons navigate instead of switching range. It was restructured before the user saw it: the title block and the chart are each links (to the caller's route value — `WeightTrendCard` is generic over it), and the toggle is a sibling button. The card's `.task` re-runs on returning from the Weight Log, so a new entry shows straight away.

**Backend:** `GET /weight-logs` takes an optional `from=YYYY-MM-DD` (inclusive; same double validation as the other date params — format via DTO, impossible dates via `parseDateString`), so the card fetches only its range. Without `from` it still returns everything (the Weight Log screen).

## Affected files

- `apps/backend/src/modules/weight-logs/dto/list-weight-logs-query.dto.ts` — new.
- `apps/backend/src/modules/weight-logs/weight-logs.repository.ts` / `.service.ts` / `.controller.ts` — optional `from`.
- `apps/backend/test/weight-logs.e2e-spec.ts` — 6 new tests.
- `apps/ios/Thryve/Features/Workout/WeightTrendViewModel.swift` — new (range, points oldest-first, date domain, latest, change).
- `apps/ios/Thryve/Components/WeightTrendCard.swift` — new.
- `apps/ios/Thryve/Features/Workout/WorkoutView.swift` — the card below the Apple Health section; `Route.weightLog`.
- `apps/ios/Thryve/Data/Repositories/WeightLogRepository.swift` (`fetchWeightLogs(from:)`), `apps/ios/Thryve/Core/Networking/Endpoint.swift` (`.weightLogs(from:)`), `apps/ios/Thryve/Core/Navigation/AppRootNavigation.swift` (threads the repository to the Dashboard).
- `apps/ios/ThryveTests/WeightTrendViewModelTests.swift` — new, 8 tests; `WeightLogViewModelTests.swift` fake gained a stub.
- Docs: `docs/plan/stories/story-11-02-dashboard-weight-trend-chart.md` (new), `docs/spec/spec.md` (section 11-02), `docs/spec/idea.md`, Epic 11, `docs/plan/todo.md`.

## Changelog

- Story, spec and plan entries written from the user's request and picks
- Backend e2e written first — red (5 failing), then the `from` filter to green
- iOS view-model tests written first — red, then the view model and card to green
- Card restructured so the range toggle can't trigger navigation (caught in self-review before the live check)
- Live-verified by the user on a physical iPhone

## Tests

- Backend: `187/187` e2e (6 new: `from` returns entries on or after it, newest first; no `from` returns everything; 400 for `yesterday`, `2026-13-01`, `2026-02-30`, `2026-9-1`) + unit, lint, build green. The first run hit the known `MongoMemoryServer` startup flake; the re-run passed.
- iOS: `228/228` on a physical device (up from 220) — 8 new `WeightTrendViewModelTests`: 7 days by default (`from` = today − 6); switching to 30 days reloads (`from` = today − 29); points oldest first; x-domain spans the whole range; latest + change; no change with one point; empty range; failed load reads as empty.

## Follow-ups

- **Test-suite flake:** still failing the first backend e2e run almost every time — fix with one shared `MongoMemoryServer` via Jest `globalSetup`.
- Possible later: a goal-weight reference line on the chart; ranges beyond 30 days.
- **Fixed 2026-09-29:** the `MongoMemoryServer` startup flake — cause was every spec starting its own `mongod` in `beforeAll` (8 at once across parallel workers), exceeding Jest's 5 s hook timeout on a cold start. Now one shared server via Jest `globalSetup`, a database per spec (`e2eMongoUri`), and a 30 s `testTimeout`; 4 consecutive runs green (cold 18 s, warm 7 s).
