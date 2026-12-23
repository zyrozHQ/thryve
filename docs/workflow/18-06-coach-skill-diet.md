# 18-06 — Coach Skill Writes the Diet Plan and Foods

> **Status:** built and verified end to end against a local backend (new code on port 3001, dev database) on 2026-11-25 during the Epics 18–19 autopilot run. **The owner's diet plan is loaded into the dev database.** The skill files live in `.claude/skills/` (untracked by the owner's earlier choice), so this commit carries the docs only.

## What was done
- New `scripts/diet_sync.py` in the coach skill (`.claude/skills/recommend-exercise/`):
  - `show-diet` — default, weekday and date plans, food rules, and unknown foods from logs.
  - `apply-diet --plan JSON [--dry-run]` — default / weekdays / dates / rules / remove; prints `was → now` per target, `no change` when equal (ids, order and whitespace ignored); keeps a meal's id when its time and name are unchanged so logs stay attached.
  - `add-foods --foods JSON [--dry-run]` — adds custom foods with their stated source (an "estimated" source marks it Needs review) or merges new aliases into an existing food.
- `thryve_api.py`: sends the admin key as `X-Admin-Key` (local `ADMIN_API_KEY`, production `PRODUCTION_ADMIN_API_KEY` with a fallback) — the old client sent the app key in both headers, which `/admin/*` rejects when a separate admin key is set; `THRYVE_LOCAL_PORT` overrides `.env`'s PORT.
- `SKILL.md` §7 — when and how to write the diet, the confirm + Production / Local / Not now rule, food sources.
- Loaded into **Local (dev DB)**: the plan's meals with their options, planned kcal and protein from the plan, carbs and fat split from the plan's daily totals in proportion to each meal's kcal (an estimate — the plan gives only daily carbs/fat), prep notes, and food rules from the plan. Added "Ragi kanji" (estimated, Needs review) and confirmed calculate matches it by alias.

## Affected files
- `.claude/skills/recommend-exercise/scripts/diet_sync.py`, `test_diet_sync.py` (3 unit tests), `thryve_api.py`, `SKILL.md` — local only (untracked)
- `docs/workflow/18-06-coach-skill-diet.md`, `docs/workflow/README.md`, `docs/plan/todo.md`, `docs/plan/stories/story-18-06-coach-skill-diet.md`

## Changelog
- Unit tests for the pure parts (id carry-over, same-day comparison, change list), then the script; dry run → write → re-run shows `no change` → read the day back from the API.
- The owner's own backend on port 3000 (started 2026-11-18) predates Epic 18; it was left running untouched, and a second server with the new code ran on 3001 for this check.

## Tests
- `python3 -m unittest` 3/3; end-to-end on local (dev DB) as above. Backend suites unchanged (435/435 e2e).

## Follow-ups
- Restart the local backend (`nx serve backend`) to pick up Epics 18–19 before testing the iPhone through the dev tunnel.
- Add `PRODUCTION_ADMIN_API_KEY` to `apps/backend/.env` before the skill writes diet data to production.
- Decide whether to commit `.claude/skills/` (it holds `profile.md` with personal details).
