# 16-02 — Seed the Rebuilt Catalog

> **Status:** done — live-verified 2026-10-20 by the owner in the admin (Local) and on the iPhone; iOS tests 242/242 on the device.

## What was done
- **Schema:** the `Exercise` schema gains optional `lyftaId`, `instructions`, `tips`, `overview`, `legacyImageUrl`, `legacyVideoUrl` and `hiddenReason`. Each is absent, never empty, when the source has none.
- **Source file:** the seed reads `dataset/catalog.json`. `loadSourceExercises(path?)` can still read the old file, which the tests use.

**Seed changes**
- **Removes optional fields the catalog no longer has:** `$unset`, unless the admin edited that field.
- **Records why it hid something:** `hiddenReason`.
- **Unhide rule:** the seed now unhides an exercise it hid itself (it has a `hiddenReason`) once the catalog stops marking it hidden. It still never unhides one hidden in the admin (`editedFields: hidden`) or one hidden before reasons were recorded.
  - This refines 13-09's "never unhides" so data fixes reach the database (e.g. the EZ Barbell exercises).

**Local dev database** (`thryve-habbit-local-clu` / `localhost`, never production)
- Backed up first to `dataset/lyfta/.backup-local-exercises-2026-10-18.json` (git-ignored).
- One-time prep: the 93 exercises 13-09 had hidden only for `numeric-equipment` got `hiddenReason: numeric-equipment`, so the seed could unhide them. Your own 204 test hides from earlier have no reason, so they stay hidden.
- `pnpm run seed:exercises`: 5,735 exercises (610 new), 4,414 visible (4,618 minus your 204 hides).
- Every workout-session done id and all 31 skill-pinned ids still resolve. The planner days on that database are empty.

## Affected files
- `apps/backend/src/modules/exercises/schemas/exercise.schema.ts` — the new fields.
- `apps/backend/src/scripts/seed-exercises.ts` — source path, new fields, `$unset`, `hiddenReason`, unhide rule.
- `apps/backend/test/seed-exercises.e2e-spec.ts` — new counts and tests:
  - new fields present and absent
  - re-seeding over the old catalog keeps every id
  - hand-edited instructions kept
  - hide reason recorded
  - seed-hidden exercise unhidden
  - idempotence compares stored data (ignoring `updatedAt`)
- `apps/backend/test/exercises.e2e-spec.ts` — data-dependent counts (total 4,618, 231 pages, related 8).

## Changelog
- Wrote the seed tests first (9 red), then the schema and seed changes.
- Idempotence: `modifiedCount` is never 0 because Mongoose bumps `updatedAt` on every upsert. That was already true before. The test now compares documents without `updatedAt`.
- Re-seeded the local dev database and restarted the backend dev server on the new code.

## Tests
- Backend e2e `315/315` (13 suites), unit `41/41`.

## Follow-ups
- Production re-seed is 16-06.
- `updatedAt` changes on every re-seed (harmless, pre-existing).
