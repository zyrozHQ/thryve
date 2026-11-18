# Changelog

Versions are shared across the monorepo: the root `package.json`, `packages/shared-types/package.json`, and the iOS `MARKETING_VERSION` in `apps/ios/project.yml` always carry the same number, and each release is tagged `v<version>` in git.

## [1.2.0] — 2026-11-18

One-time plans (Epic 17).

- A date can have its own one-time workout, which replaces that weekday's weekly plan for that date only (an empty one is a rest day). Plan it from the Dashboard (**PLAN** on today or a future day), from Today's list (**EDIT TODAY'S PLAN**, covering Epic 15's add, delete, edit and swap), from the admin's new **Calendar**, or with `/recommend-exercise week`. A ONE-TIME PLAN badge marks those days.
- One-time plans can be moved to another date, reset to the weekly plan, or made recurring (Replace or Add into a weekday).
- Habits can be **One time**: due on one date next to the recurring ones, with no streak and a single reminder. They leave the Habits list once ticked off or once their date has passed, and can be made recurring.
- API: `/planner/dates/:date` (GET, PUT, DELETE, entry edits, swap, move, make-recurring) and `GET /planner/dates?from=&to=`. `isOneTime` is added to today's and any day's workout. Habits gain `repeat: "once"` with a `date`.
- **Ship the backend and the iOS build together:** app 1.1.0 can't read one-time habits.

## [1.1.0] — 2026-10-20

Exercise admin and the Lyfta exercise catalog.

- Exercise admin (Epic 13): a local React admin app (`nx serve admin`) that can switch between the local backend and production, behind `X-Admin-Key`. It can browse, edit, add custom, hide/unhide and bulk-hide exercises, filter by equipment, and plan the week. Also adds the missing-media report and import scripts, and review of media suggestions. Re-seeds keep admin edits.
- Lyfta catalog (Epic 16): 5,735 exercises (4,618 visible, up from 4,216). Every existing id is kept, and the previous media is kept as legacy URLs. Production was re-seeded from a laptop after a backup of `exercises`.
- 5 new body parts (Plyometrics, Weightlifting, Yoga, Full body, Stretching) and 7 named equipment types.
- iOS: the Library has 20 body-part chips, and Exercise Detail shows an Overview, a numbered Instructions card and a Key Tips card.
- `pnpm run check:exercise-refs` confirms that stored exercise ids still resolve before and after a re-seed.

## [1.0.0] — 2026-09-29

First production release.

- Backend on Render at https://thryve.zyrozhq.com: API-key auth, configurable `APP_TIMEZONE`, and the exercise catalog seeded.
- iOS 1.0.0 distributed through Firebase App Distribution (team `22G49VWYYZ`).
- Covers Epics 00–06 and 08–11: onboarding, exercise library, habits, the daily dashboard, workout planner and today's workout, Apple Health stat cards and calendar, profile and settings, local habit reminders, and weight tracking.
- Epic 07 (Workout Diary, 07-01 and 07-02) is built and tested. It is waiting on its live check.

[1.2.0]: https://github.com/zyrozHQ/thryve/releases/tag/v1.2.0
[1.1.0]: https://github.com/zyrozHQ/thryve/releases/tag/v1.1.0
[1.0.0]: https://github.com/zyrozHQ/thryve/releases/tag/v1.0.0
