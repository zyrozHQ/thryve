# 09-03 — Notifications Settings Entry Point

## What was done

Settings gains an **Account** section with a single **Notifications** nav row (`docs/spec/idea.md`'s Settings screen), pushing a new Notifications screen that shows the system notification-permission status and the one action that fits it. iOS-only — no backend (Backend Task N/A, as the story expected).

**The screen is a permission-status view, not a second reminder manager.** Per-habit reminders stay on each habit's Edit Existing form (Epic 03); this screen only says so in one line. The status collapses iOS's five `UNAuthorizationStatus` values into the three this app acts on (`NotificationPermissionStatus`): **not determined** → "Allow Notifications" (shows the system prompt); **denied** → "Open iOS Settings" (iOS never re-prompts after a denial, so that's the only fix); **allowed** (including provisional/ephemeral) → no action. The status refreshes on appear and whenever the app becomes active again, so returning from iOS Settings shows the new state immediately.

**Navigation made testable as plain data.** `ProgressTabView`'s private `Route` enum became an internal `SettingsRoute` (plus a small `SettingsRow` value), and `ProgressTabViewModel` exposes `accountRows` — the same "plain data, not baked into the view" approach `AppTab` already uses for the tab bar. The Testing Task's "navigation wiring" test checks that the Account section's one row is Notifications → `.notifications`; the view's `navigationDestination` switch over `SettingsRoute` is exhaustive, so a route without a destination screen can't compile.

**`NotificationPermissionRepository` is deliberately reusable** — it's what Story 10-01's reminders will check (and prompt through) before scheduling anything.

**Mid-story product decision (not part of 09-03's own scope):** the user switched habit reminders from Firebase Cloud Messaging to **on-device local notifications** with **simple repeating reminders** (accepting that a reminder still fires on a day the habit is already done). This story's permission screen is exactly what local notifications need too, so nothing here changed. Docs updated in the same session: `README.md` + `docs/spec/idea.md` Tech Stack rows, Story 10-01 rewritten (iOS-only, Backend N/A, new criteria incl. midnight/weekday rollover and launch re-sync), Epic 10 and `docs/plan/todo.md` renamed "Habit Reminder Notifications" (file names kept so links don't break).

## Affected files

- `apps/ios/Thryve/Data/Repositories/NotificationPermissionRepository.swift` — new; `NotificationPermissionStatus`, protocol, `UNUserNotificationCenter` implementation.
- `apps/ios/Thryve/Features/Progress/NotificationsViewModel.swift` — new; status + `primaryAction`, `refresh`, `requestPermission` (no-op once iOS has answered).
- `apps/ios/Thryve/Features/Progress/NotificationsView.swift` — new; status card, action button, habit-reminders note, refresh on `scenePhase` → active.
- `apps/ios/Thryve/Features/Progress/ProgressTabViewModel.swift` — `SettingsRoute` (moved out of the view, + `.notifications`), `SettingsRow`, `accountRows`.
- `apps/ios/Thryve/Features/Progress/ProgressTabView.swift` — Account section, `.notifications` destination, uses `SettingsRoute`.
- `apps/ios/Thryve/App/AppEnvironment.swift`, `apps/ios/Thryve/App/AppRootView.swift`, `apps/ios/Thryve/Core/Navigation/AppRootNavigation.swift` — build and thread the repository.
- `apps/ios/ThryveTests/NotificationsViewModelTests.swift` — new, 6 tests.
- `apps/ios/ThryveTests/ProgressTabViewModelTests.swift` — 1 new test (navigation wiring).
- Docs (local-notifications switch): `README.md`, `docs/spec/idea.md`, `docs/plan/stories/story-10-01-habit-reminder-notifications.md`, `docs/plan/epics/epic-10-push-notifications.md`, `docs/plan/todo.md`.

## Changelog

- iOS tests written first — red (build failure: `NotificationPermissionStatus`/`NotificationsViewModel`/`accountRows` didn't exist), then implemented to green
- Account → Notifications row + Notifications permission-status screen
- Habit reminders switched from FCM to local notifications (docs only; implementation is Story 10-01)
- Live-verified by the user on a physical iPhone: Account section + row render, row opens the screen, "Not set up yet" → Allow Notifications → system prompt → status updates, denied → Open iOS Settings → changing it there and returning updates the status

## Tests

- iOS: `163/163` passing, **run on a physical device** (up from 156) — 7 new:
  - `NotificationsViewModelTests`: status unknown before the first refresh; refresh reflects each system status; primary action per status (ask / open Settings / none); requesting updates to the system's answer; requesting is a no-op once iOS has answered; refresh picks up a change made in iOS Settings.
  - `ProgressTabViewModelTests`: the Account section's Notifications row routes to `.notifications` (the story's Testing Task).
- Backend: no changes — `156/156` e2e + unit suite green, re-run to confirm unaffected.

## Follow-ups

- **Epic 09's code is complete**; the epic isn't checked off only because 09-01's avatar upload still waits on a working R2 token.
- **Next: Story 10-01 (local habit reminders)** — reuse `NotificationPermissionRepository` for the prompt/denied handling on the habit form.
- No reference design exists for the Notifications screen; it follows Settings' own section/row styling — reconcile if one lands.
