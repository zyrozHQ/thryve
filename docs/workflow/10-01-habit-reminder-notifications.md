# 10-01 — Habit Reminder Notifications (Local)

## What was done

**Completes Epic 10.** Habit reminders are **on-device local notifications** — the user switched away from Firebase Cloud Messaging during Story 09-03 (see that log), choosing **simple repeating reminders**. iOS-only; Backend Task N/A — no device tokens, no server scheduler, no Firebase project.

**Three layers, each testable on its own:**
- **`HabitReminderSchedule` (pure)** — which reminders a habit needs and when, with no `UserNotifications` dependency, so the arithmetic is unit-tested directly. Daily → one every-day reminder; Specific Days → one per selected weekday. Reminder time = `timeOfDay` minus `remindBeforeMinutes`; if that crosses midnight, a Specific Days reminder moves to the **previous weekday** (Monday 00:10 − 30 min → Sunday 23:40; Sunday wraps to Saturday), while a Daily reminder just wraps the time (the day before is a reminder day too). A malformed `timeOfDay` yields no reminder rather than a wrong one. Identifiers are `habit-<id>` / `habit-<id>-<day>`, matched exactly so habit `h1` never touches `h12`'s reminders.
- **`LocalHabitReminderScheduler`** — repeating `UNCalendarNotificationTrigger`s. `schedule(for:)` replaces one habit's reminders (none if its reminders are off); `removeReminders(forHabitId:)`; `resync(_:)` replaces every habit reminder. Schedules nothing unless notifications are allowed; stops at iOS's 64-pending limit and logs it. Logs via `print()` so it shows in `ios:run`'s console (per `AGENTS.md`).
- **`HabitReminderSync`** — on every launch, rebuilds reminders from `GET /habits` so they can't drift from the server. A fetch failure (offline, backend down) keeps the existing reminders instead of wiping them.

**Habit form (Edit Existing):** a successful create/edit schedules reminders **from the habit the server returned** (so they match what's stored); a successful delete removes them; a failed save/delete changes nothing. Turning on Enable Notifications asks iOS for permission the first time (never on turning it off, never again once iOS has answered); if permission is denied, the form says reminders won't appear and points to Settings → Notifications (Story 09-03's screen, whose `NotificationPermissionRepository` this reuses).

**Added beyond the story, disclosed:** `ForegroundNotificationPresenter` — iOS drops a local notification that fires while the app is open unless a delegate opts in; reminders now show as a banner with sound in the foreground too.

**Accepted trade-off (user decision):** repeating reminders still fire on a day the habit was already checked off.

## Affected files

- `apps/ios/Thryve/Features/Habits/HabitReminderSchedule.swift` — new; `HabitReminder`, `HabitReminderSchedule`, `DayOfWeek.calendarWeekday`.
- `apps/ios/Thryve/Data/Repositories/HabitReminderScheduler.swift` — new; protocol, `LocalHabitReminderScheduler`, `HabitReminderSync`.
- `apps/ios/Thryve/Core/Notifications/ForegroundNotificationPresenter.swift` — new.
- `apps/ios/Thryve/Features/Habits/HabitFormViewModel.swift` — takes the scheduler + permission repository; schedules on save, removes on delete; `loadNotificationPermission`, `remindersEnabledChanged`, `showsNotificationsDeniedWarning`.
- `apps/ios/Thryve/Features/Habits/HabitFormView.swift` — permission load on appear, prompt on toggle, denied note.
- `apps/ios/Thryve/Features/Habits/HabitsView.swift`, `apps/ios/Thryve/Core/Navigation/AppRootNavigation.swift`, `apps/ios/Thryve/App/AppRootView.swift` — thread the scheduler; launch-time resync.
- `apps/ios/Thryve/App/AppEnvironment.swift` — builds the scheduler, sync, and foreground presenter (set as the notification-center delegate).
- `apps/ios/ThryveTests/HabitReminderScheduleTests.swift` (9), `HabitReminderSyncTests.swift` (2) — new.
- `apps/ios/ThryveTests/FakeHabitReminderScheduler.swift` — new shared fakes (`FakeHabitReminderScheduler`, `StubNotificationPermissionRepository`).
- `apps/ios/ThryveTests/HabitFormViewModelTests.swift` — 10 new tests; all 18 existing constructions pass the fakes.

## Changelog

- iOS tests written first — red (build failure: `HabitReminderScheduler`/`HabitReminderSync` didn't exist), then implemented to green
- Local repeating habit reminders, kept in sync on create/edit/delete and re-synced on launch
- Permission prompt + denied note on the habit form; foreground banners
- One test-harness hiccup: the first on-device run failed on a locked iPhone (build fine); re-run after unlocking passed
- Live-verified by the user on a physical iPhone: a habit reminder was delivered as a notification

## Tests

- iOS: `184/184` passing, **run on a physical device** (up from 163) — 21 new:
  - `HabitReminderScheduleTests` (9): Daily → one every-day reminder at time − offset; reminders off → none; Specific Days → one per selected day; midnight crossing moves a Specific Days reminder to the previous weekday; Sunday wraps to Saturday; Daily midnight crossing just wraps the time; malformed time → none; reminder text; identifier matching is exact (`h1` ≠ `h12`).
  - `HabitFormViewModelTests` (10): create schedules; edit reschedules (incl. turned off); failed save schedules nothing; delete removes; failed delete keeps; turning on asks permission when not yet asked; turning off never asks; denied → warning without asking; declining the prompt → warning; no warning when reminders are off.
  - `HabitReminderSyncTests` (2): launch resync uses the server's habit list; a fetch failure leaves existing reminders alone.
- Backend: no changes — `156/156` e2e + unit suite green, re-run to confirm unaffected.
- `LocalHabitReminderScheduler` itself (the thin `UNUserNotificationCenter` wrapper) has no unit tests — covered by the on-device delivery check.

## Follow-ups

- **Epic 10 complete.** Every story in the plan is now built; what remains is the user's live walkthrough of the Epic 05–08 stories, the R2 token (06-04 iOS capture UI, 09-01 avatar), and the open product questions (06-01, 06-05, 07-01, 08-02).
- Only reminder delivery was explicitly confirmed live; worth a quick pass on a Specific Days habit and on deleting a habit with reminders during the walkthrough.
- Not in scope, possible later: skipping a reminder on a day the habit is already done (would need rolling one-off notifications), and tapping a reminder to open that habit.
