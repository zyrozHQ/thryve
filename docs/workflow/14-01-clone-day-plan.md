# 14-01 — Clone a Day's Plan

> **Status:** done — live-verified 2026-11-25 by the owner on the iPhone and the admin app (local backend, dev database).

## What was done
**Backend**
- `POST /planner/:day/clone-from/:sourceDay` appends copies of the source day's entries (sets, reps, weight; new entry ids) to the end of the target day, in the source's order, and returns `{ day, exercises, copied, skippedDuplicates, skippedHidden }`.
  - Exercises already in the target are skipped, as are exercises hidden since they were planned. Nothing in the target is removed or changed; a target with no plan yet is created.
  - Copying nothing (all duplicates, or an empty source) is a `200` with `copied: 0` and no write.
  - Cloning a day into itself, or an invalid day, is a `400`.
- The append/skip logic is a shared private `copiesToAppend` in `planner.service.ts`, now used by both 17-04's `makeRecurring` (add mode) and this clone.
- Today's workout reads the weekly plan live, so cloning into today's weekday shows up at once with DONE state kept. If today has its own one-time plan (17-01), the clone only changes the weekly plan — the one-time plan is never touched. This is how Criterion 5's "today's customized list" (originally 15-01) is met now that Epic 15 was delivered through 17-02.

**iOS**
- Planner: a **CLONE FROM…** action for the selected day opens a sheet ("Clone into Thursday") listing the other six days with their exercise counts; empty days are disabled. A loading error shows Retry.
- The result shows under the day: "Copied 3 exercises from Monday · 1 already in Thursday was skipped", or "Nothing to copy — Thursday already has all of Monday's exercises." A failed clone says the day is unchanged. Switching days clears the message.

**Admin**
- Each weekly-planner day column has a **Clone from…** dropdown (other days with counts, empty days disabled) calling the same endpoint, with the same result message (`cloneResultMessage` in `types.ts`).

## Affected files
- Backend: `src/modules/planner/planner.controller.ts` (route), `planner.service.ts` (`cloneFrom`, shared `copiesToAppend`), `dto/planner-day-response.dto.ts` (`CloneDayResponseDto`); new `test/planner-clone.e2e-spec.ts` (9 cases).
- iOS: `Models/Planner.swift` (`CloneSource`, clone result + message), `Core/Networking/Endpoint.swift`, `Data/Repositories/PlannerRepository.swift`, `Features/Planner/PlannerViewModel.swift`, `PlannerView.swift`; `ThryveTests/PlannerViewModelTests.swift` (+6).
- Admin: `features/planner/api.ts` (`useCloneDay`), `types.ts`, `PlannerPage.tsx` (`CloneFrom`), `test/fakeApi.ts` (clone route); new `PlannerClone.test.tsx` (5 cases). `PlannerPage.test.tsx`/`CalendarPage.test.tsx` changes are formatting only.

## Changelog
- Backend e2e cases first (red), then the endpoint; `makeRecurring`'s add/skip logic pulled out into `copiesToAppend` and reused (17-04's follow-up).
- iOS view-model tests first, then the sheet and message.
- Admin test first, then the dropdown.
- Live check by the owner: picker counts, append order, duplicate skip and "Nothing to copy", independent copies, cloning into today (DONE kept; one-time plan untouched), and the admin dropdown.

## Tests
- Backend e2e 398/398 (+9), backend unit 41/41, admin 76/76 (+5), iOS 278/278 (+6) on the iPhone (scheme `Thryve-Dev`).

## Follow-ups
- Not committed or deployed yet. The clone works with the 1.2.0 iOS build's backend, but the iPhone action needs a new iOS build.
- Out of scope, per the epic: reordering within a day, named templates, copying to several days at once.
