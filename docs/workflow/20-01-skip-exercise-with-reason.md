# 20-01 — Skip an Exercise with a Reason

## What was done
The owner asked (2026-12-03) for a **Skip** option next to **Mark as done** in the PWA, with a reason text area, so every exercise ends the day either done or skipped. Choices made in chat: the reason is **required**; **Complete Workout** unlocks once everything is done **or** skipped (even all skipped); reasons show on **past days**, in the **Workout Diary** and to the **coach skill**; **PWA + backend only** (the iPhone app is unchanged). Spec: `docs/spec/spec.md#20-01`. Built test-first (backend e2e red → green, PWA tests red → green), then live-checked by the owner on the local backend + PWA.

## Affected files
- `apps/backend/src/modules/workout-sessions/schemas/workout-session.schema.ts` — `skipped: [{ exerciseId, name, reason, skippedAt }]` (name kept so the diary reads after plan edits)
- `…/workout-sessions.repository.ts` — `skipExercise` / `unskipExercise`; marking done `$pull`s a skip
- `…/workout-sessions.service.ts` — skip/unskip, `status` + `skipReason` on day/today, completion accepts done-or-skipped and returns `skippedCount`
- `…/workout-sessions.controller.ts` — `PUT` / `DELETE /workout-sessions/today/exercises/:exerciseId/skip`
- `…/dto/skip-workout-session-exercise.dto.ts` (new) — trimmed reason, 1–200 chars
- `…/dto/today-workout-session-response.dto.ts`, `completion-summary-response.dto.ts`, `workout-session-detail-response.dto.ts` — `status`, `skipReason`, `skippedCount`, `skipped[]`
- `apps/backend/test/workout-sessions.e2e-spec.ts` — 20 new cases
- `apps/pwa/src/components/cards.tsx` — row actions: MARK AS DONE + SKIP, SKIPPED pill, reason line, past-day SKIPPED status
- `apps/pwa/src/features/workout/DayWorkoutScreen.tsx` — reason sheet, Edit reason / Undo skip menu, completion rule
- `apps/pwa/src/features/workout/CompletionScreen.tsx`, `features/settings/SessionDetailScreen.tsx` — done/skipped counts, skipped list
- `apps/pwa/src/core/api/{types,endpoints}.ts`, `core/domain.ts` (`exerciseStatus`), `components/Icon.tsx` (`skip`), `test/mockApi.tsx` (router state)
- `apps/pwa/src/features/workout/skip.test.tsx` (new) — 6 cases
- `.claude/skills/recommend-exercise/scripts/planner_sync.py` — `show-log START END` (local skill files, not committed)
- `.claude/skills/recommend-exercise/SKILL.md` — step 4a reads the last 7 days' log and acts on skip reasons
- Docs: `docs/spec/spec.md`, `docs/spec/idea.md`, `docs/plan/epics/epic-20-skip-exercise.md`, `docs/plan/stories/story-20-01-skip-exercise-with-reason.md`, `docs/plan/todo.md`

## Changelog
- Spec section, epic and story written from the owner's four answers
- Backend e2e tests written first (19 failing), then implemented → green
- PWA tests written first (5 failing), then implemented → green
- `show-log` added to the coach skill and run read-only against production
- Owner live-checked on the local backend + PWA (test workout for 3 Dec seeded on the **local** DB only)

## Tests
- Backend e2e `491/491` passing; backend unit `81/81`; PWA `21/21`; lint (pwa, backend) and both builds pass

## Follow-ups
- Skip on the iPhone app (a later build) — until then it shows a skipped exercise as not done
- Optional: show skip reasons in the admin app
