# Changelog

Versions are shared across the monorepo: the root `package.json`, `packages/shared-types/package.json`, and the iOS `MARKETING_VERSION` in `apps/ios/project.yml` always carry the same number, and each release is tagged `v<version>` in git.

## [1.0.0] — 2026-09-29

First production release.

- Backend on Render at https://thryve.zyrozhq.com: API-key auth, configurable `APP_TIMEZONE`, and the exercise catalog seeded.
- iOS 1.0.0 distributed through Firebase App Distribution (team `22G49VWYYZ`).
- Covers Epics 00–06 and 08–11: onboarding, exercise library, habits, the daily dashboard, workout planner and today's workout, Apple Health stat cards and calendar, profile and settings, local habit reminders, and weight tracking.
- Epic 07 (Workout Diary, 07-01 and 07-02) is built and tested. It is waiting on its live check.

[1.0.0]: https://github.com/zyrozHQ/thryve/releases/tag/v1.0.0
