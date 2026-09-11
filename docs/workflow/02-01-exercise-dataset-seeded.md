# 02-01 — Exercise Dataset Seeded into MongoDB

## What was done
Built the `exercises` collection's schema and a repeatable, idempotent seed script importing `dataset/massaged_excersise.json`'s 5,125 real exercises into MongoDB — the first piece of Epic 02 (Exercise Library Foundation), and the data every later Library/Planner/Today's List story depends on.

The source dataset is already shaped for direct Mongo import: every record's own `id`/`_id` (identical, always) is a stable 24-hex-character string in valid `ObjectId` format. The seed script uses that value directly as the document's `_id` rather than letting Mongo auto-generate one — that's what makes re-seeding trivially idempotent (Criterion 3): a `bulkWrite` of `updateOne` upserts keyed by `_id` either creates a document once or matches/updates the same one forever after, never inserting a duplicate. Verified against real MongoDB Atlas by running the script twice: the first run reported `upserted: 5125, matched: 0`; the second, unchanged, reported `upserted: 0, matched: 5125`.

Field names are camelCase ports of the source's snake_case fields (`image_url` → `imageUrl`, `body_parts` → `bodyParts`, etc.), matching this codebase's convention elsewhere. Two fields from the source are deliberately dropped entirely and never touch the schema: `instructions` (0% populated — Criterion 4, along with Description/Key Tips which were never present as separate fields in the first place) and `video_name` (a YouTube video ID, unused per the Tech Stack's "streamed directly from a hosted MP4 URL, no separate video platform" decision).

Criterion 2 ("fields absent in the source are stored as genuinely absent, not empty strings/nulls") needed two things to actually hold: first, the mapping function only assigns `imageUrl`/`videoUrl`/`targetMuscles`/`synergistMuscles` onto the document object when the source value is truthy (a single check handles all of the source's three different "absent" spellings — missing key, `null`, and `''`/`[]` — since all three are falsy in JS); second, and less obvious, Mongoose defaults *every* array-type schema path to `[]` automatically unless told otherwise, so even correctly *omitting* `targetMuscles` from the write still resulted in a stored `[]` until the schema explicitly set `default: undefined` on both optional array fields to override that.

## Affected files
- `apps/backend/src/modules/exercises/schemas/exercise.schema.ts` — new; camelCase fields, optional fields un-required with `default: undefined` on the array ones, standard `deletedAt` soft-delete field per convention
- `apps/backend/src/modules/exercises/exercises.module.ts` — new; schema registration only — controller/service/repository land in Story 02-02
- `apps/backend/src/app.module.ts` — registers `ExercisesModule`
- `apps/backend/src/scripts/seed-exercises.ts` — new; `loadSourceExercises()`, `toExerciseDocument()`, and `seedExercises(appContext)` are all exported (and unit/e2e-tested directly) — the file's own `main()` is just a thin CLI wrapper around `seedExercises()` using `NestFactory.createApplicationContext(AppModule)`, run via `pnpm run seed:exercises` (`ts-node`, no separate build step)
- `apps/backend/test/seed-exercises.e2e-spec.ts` — new; 5 tests (full count, a fully-populated record's shape, a record with genuinely-missing fields, dropped-fields check, idempotent re-run)
- `package.json` — added the `seed:exercises` script

## Changelog
- Inspected `dataset/massaged_excersise.json` directly (Python) to confirm real field-presence stats before writing the schema: `video_url` empty in 2,131/5,125 (41.6%, matches step-09's figure), `target_muscles` empty in 723/5,125 (14.1%, matches too), `instructions` empty in all 5,125 (0%), and confirmed every record's `id`/`_id` are identical, unique, and valid 24-hex `ObjectId` format
- Built the schema, module, and seed script; wrote the failing e2e test first (`mongodb-memory-server`, matching `profile.e2e-spec.ts`'s dynamic-import-after-env-set pattern, extended here with a type-only import of `SeedResult` so the type is available without triggering the same eager-`AppModule`-import problem)
- First run hit exactly the Mongoose array-default gotcha described above (`targetMuscles` came back `[]` instead of omitted) — fixed with `default: undefined` on both optional array fields
- `nx run backend:test-e2e -- --testPathPatterns=seed-exercises` → 5/5 green; `nx run-many -t lint test test-e2e build -p backend` → all green
- Live-verified against real MongoDB Atlas: ran `pnpm run seed:exercises` (well, its underlying `ts-node` invocation) twice — first `upserted: 5125, modified: 0, matched: 0`, second `upserted: 0, modified: 5125, matched: 5125`, confirming idempotency against the real database too, not just the in-memory test one

## Tests
- Backend: `5/5` e2e passing (`nx run backend:test-e2e -- --testPathPatterns=seed-exercises`) + `nx run-many -t lint test test-e2e build -p backend` all green
- Live verification: `pnpm run seed:exercises` run twice against real MongoDB Atlas — first populates all 5,125, second matches all 5,125 with zero new inserts
- No iOS changes this story (Backend/Migration only, per its own Out of Scope)

## Follow-ups
- The `GET /exercises` browse/search/filter API (controller/service/repository on top of this same schema/module) is Story 02-02 — explicitly out of scope here.
- `related_exercises`, `equipments`-based filtering, and custom `sortPriority` ordering are stored but deliberately unused per spec step 09's Out of Scope notes — don't build UI against them without re-confirming that decision first.
- No reseed-trigger mechanism exists beyond manually running `pnpm run seed:exercises` — flagged open in spec step 09; fine for now since the source dataset is static.

## Related
- Depends on [00-02 — Backend Application Scaffold & Health Check](./00-02-backend-scaffold-health-check.md)
