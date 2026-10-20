# 16-06 — Production Switch-over

> **Status:** only the read-only reference check is built (2026-10-18). **Production was not touched**: no backup, deploy or re-seed. Not checked off.

## What was done
`apps/backend/src/scripts/check-exercise-refs.ts` (`pnpm run check:exercise-refs`) checks that every stored exercise id still resolves:
- planner entries, workout-session done ids and media suggestions
- the ids pinned in `.claude/skills/recommend-exercise/` (`profile.md`, `plans/*.md`)

It is read-only and has two modes:
- **default:** against the database itself (after a re-seed)
- **`-- --catalog`:** against `dataset/catalog.json` (before a re-seed)

Custom exercises always count, and hidden ones count as present. It exits 1 if anything is missing.

Run on the local dev database: `ok: true` in both modes (5 done ids, 31 pinned ids, 0 planner entries, 0 suggestions).

## Affected files
- `apps/backend/src/scripts/check-exercise-refs.ts` — new.
- `apps/backend/test/check-exercise-refs.e2e-spec.ts` — 4 tests: reports missing ids per area, catalog mode with custom ids, read-only.
- `package.json` — `check:exercise-refs` script.

## Changelog
- Test first (red: module missing), then the script.
- The command-line run found the connection not yet open (the test had awaited it itself). Fixed by awaiting `connection.asPromise()`.

## Tests
- Backend e2e `315/315`.

## Follow-ups — the switch-over, in order (owner to run)
1. Live-check 16-01..16-05 locally. Commit, then deploy the backend; this includes 13-08/13-09's seed changes.
2. Set `ADMIN_API_KEY` in Render if not done (Epic 13).
3. **Back up** production `exercises`: an Atlas snapshot or `mongodump --uri "$PROD_URI" --collection exercises`.
4. With `MONGODB_URI` set to production:
   - `pnpm run check:exercise-refs -- --catalog`, which must say `ok: true`
   - `pnpm run seed:exercises`
   - `pnpm run check:exercise-refs`
5. On the iPhone: Planner and Today unchanged, Library shows the new data, 20 sampled exercises play their media. Then check the skill's planner sync.
6. **Rollback:** restore the `exercises` backup; no other collection is written by the seed.
7. Add the backup and restore steps to README's Production section.
