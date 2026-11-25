# 18-04 — Diet Tab on the iPhone

> **Status:** built test-first and committed 2026-11-25 during the Epics 18–19 autopilot run; iOS tests run on the owner's iPhone (it stayed reachable over the network). **Live check pending** — opening the tab against the local backend with a plan loaded (18-03 / 18-06).

## What was done
- Fifth tab **Diet** (`fork.knife`) between Habits and Library; `AppTab`, `AppRootNavigation`, `AppRootView` and `AppEnvironment` wired.
- `DietView` / `DietViewModel`: opens on today; previous / next arrows and a **TODAY** button when off today; title "Today, Wed 25 Nov" / "Tomorrow, …" / "Yesterday, …"; a "PLAN · READ ONLY" / "PAST · READ ONLY" line off today (`isReadOnly` drives 18-05's logging controls).
- Planned totals header (kcal, protein, carbs, fat) with the plan source when not the default ("Wednesday plan", "Plan for this date").
- **Get ready** card: on today the next day's prep notes ("Get ready for tomorrow"); on a future date that date's own; nothing on a past date.
- Meals in time order (`MealCard`: time, name, each option's description with kcal and protein; option labels shown when there's more than one), a collapsible **Food rules** card.
- States: loading, error with Retry, no plan ("No diet plan yet — set one up in the admin app."), a date with zero meals, pull to refresh. A slower response for a date already left is dropped.
- **Meal reminders**: `MealReminderSchedule` (pure) makes one one-shot reminder per meal 10 minutes before it, future only, identifiers `diet-<date>-<mealId>` (never collide with `habit-`); `LocalMealReminderScheduler` replaces all `diet-` reminders on each load of the tab with today + 6 days (capped at 40, leaving room for habits under iOS's 64), only when notifications are allowed. Toggle in the tab's bell menu (default on, `UserDefaults`); off removes them.

## Affected files
- `apps/ios/Thryve/Models/Diet.swift`; `Data/Repositories/DietRepository.swift`, `MealReminderScheduler.swift`; `Core/Persistence/MealReminderSettingsStore.swift`; `Features/Diet/DietView.swift`, `DietViewModel.swift`, `MealReminderSchedule.swift`
- `Core/Networking/Endpoint.swift` (`dietDay`, `dietRules`), `Core/Navigation/AppTab.swift`, `AppRootNavigation.swift`, `App/AppRootView.swift`, `App/AppEnvironment.swift`
- Tests: `ThryveTests/DietViewModelTests.swift` (12), `MealReminderScheduleTests.swift` (4), `FakeDietRepository.swift`, `TabBarSmokeTests.swift` (five tabs, Diet title/icon)

## Changelog
- Tests first (view model, reminder schedule, tab order), then the models, repository, scheduler, view model and view; device build, then the full suite on the iPhone.

## Tests
- iOS 295/295 on the iPhone (+17). Backend unchanged (418/418 e2e).

## Follow-ups
- Logging (18-05) adds the today-only controls and planned-vs-actual.
- `idea.md` mentions a reminder notification opening the Diet tab on today — not done (notification taps open the app on its last tab, like habit reminders).
