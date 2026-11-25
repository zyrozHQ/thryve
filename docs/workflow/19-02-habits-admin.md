# 19-02 — Habits in the Admin App

> **Status:** built test-first and committed 2026-11-25 during the Epics 18–19 autopilot run. **Live check pending** (`nx serve admin` → Local → Habits).

## What was done
- **Backend:** `GET /api/habits/:id/history?days=7` (1–91 days) — oldest first, ending today: `done`, `missed` (due, past, not done — with or without the sweep's row), `pending` (due today, not yet done) or `not_due` (not scheduled that day, or before the habit existed). Specific Days and One time follow their schedules. Unknown habit → 404.
- **Admin app — Habits** (new nav item): habits grouped Daily / Supplements / Health / Other (the admin groups one-time habits by their group too, with "One time · <date>" in the schedule line); each row shows the note, "Daily · 13:30 · reminder 10 min before" (or the days / one-time date), the streak and a 7-day strip (green done, red missed, amber today pending, grey not due). **New habit** / **Edit** use one form with every field the iPhone form has plus Note and Group (Repeat: Daily, Specific days with day checkboxes, One time with a date; time HH:mm; reminders + remind-before). **Delete** asks first ("Deleting removes its history.") and only deletes on **Confirm delete**. Uses the existing `/api/habits` endpoints (the admin key is accepted there since 13-01); reminders follow on the iPhone's next app open.

## Affected files
- Backend: `modules/habits/dto/habit-history.dto.ts`, `habits.controller.ts`, `habits.service.ts`; `test/habits-history.e2e-spec.ts` (5 cases)
- Admin: `features/habits/` — `types.ts`, `api.ts`, `HabitForm.tsx`, `HabitsPage.tsx`, `Habits.test.tsx` (5 cases); `routes/AppRoutes.tsx`, `routes/AppLayout.tsx`; `test/fakeApi.ts` (habit routes)

## Changelog
- Backend e2e first, then the history endpoint; admin tests first, then the page and form.

## Tests
- Backend e2e 446/446 (+5), unit 75/75; admin 90/90 (+5); lint and typecheck clean.

## Follow-ups
- None beyond the live check.
