# 19-05 — Coach Skill Writes Habits, Goal & Cardio

> **Status:** built test-first 2026-11-26; script tests green and a full smoke run on **Local** passed. Criteria 1–2 verified on Local; **criteria 3–4 pending** (the owner loads the 11-week plan through `/recommend-exercise` and applies the 16 Dec phase change). Skill files live in `.claude/skills/` (local only, not in git: `profile.md` holds personal details).

## What was done
- **`habits_sync.py`** (new): `show-habits`; `apply-habits --plan JSON [--dry-run] [--allow-delete]` matches habits by name (case and spaces ignored), leaves habits the plan doesn't name alone, a missing key keeps its value, `null` clears `note` / `healthLink`, `rename` renames, one-time habits with a `date`; a plan with a delete writes nothing without `--allow-delete`. `show-goal` (checkpoints next to logged weights); `apply-goal --goal JSON` (start / target date and weight, weigh-in day, optional checkpoints; without them the server's straight line, mirrored locally to preview, including JS `Math.round`).
- **`planner_sync.py`:** timed (cardio) entries — `cardio: {minutes, speedKmh, inclinePct, zone, intervals}` in dated and weekly plans, sent as 1 × minutes; `cardio: null` turns an entry back into sets; minutes validated 1–300; `show` / `show-dates` print the summary.
- **`SKILL.md`:** section 6 maps cardio and intervals to timed entries; new section 8 (habits, goal, cardio; deletes asked separately after the instance question; phase changes on 16 Dec, 13 Jan, 3 Feb as one dry-run and one confirmation); wider description and `argument-hint`; `allowed-tools` adds `diet_sync.py` and `habits_sync.py`.
- **Backend fix found by the smoke run:** the built backend crashed on start ("Cannot determine a type for Goal.weighInDay") — `type: String` on the schema; committed `4fd7e54`.
- **Diet split (same session, owner's request):** meal planning moved to a new local skill `/recommend-diet` — the owner's 11-week plan (`plan.md`) as its source of truth (about 2,000 kcal, 120–130 g protein under 140 g), only the dates asked, preferences asked first, 3 priced options per meal, the owner picks, then a dry-run and the instance question; dated plans only, no default day. `diet_sync.py` gained `calc` (prices meals with `POST /diet/calculate`). `/recommend-exercise` keeps the food table only. Production's default diet day and rules were cleared; Fri 27 Nov's vegetarian day was planned this way and written to production.

## Affected files
- `.claude/skills/recommend-exercise/scripts/habits_sync.py` (new), `test_habits_sync.py` (new, 18 cases)
- `.claude/skills/recommend-exercise/scripts/planner_sync.py` — `cardio_text`, `clean_cardio`, `fmt`, `dated_body`, `weekly_patch`, `resolve`
- `.claude/skills/recommend-exercise/scripts/diet_sync.py` — `calc`, `calc_lines`; `test_diet_sync.py` (+1)
- `.claude/skills/recommend-exercise/SKILL.md` — sections 6–8, frontmatter
- `.claude/skills/recommend-diet/SKILL.md`, `plan.md` (new)
- `apps/backend/src/modules/goals/schemas/goal.schema.ts` — `weighInDay` type (`4fd7e54`)

## Changelog
- 2026-11-26 — script tests written first (red), then the commands; Local smoke run: habit create / update / no change on re-run / delete refused then allowed; goal 110 kg (25 Nov) → 98 kg (12 Feb), Wednesdays, 12 checkpoints; dated cardio written, switched to intervals, reset; weekly Thursday cardio written, changed, cleared.
- 2026-11-26 — goal schema fix committed and pushed (`4fd7e54`).
- 2026-11-26 — `/recommend-diet` created and reworked around the owner's plan; production diet cleared; Black coffee added to the production food table (USDA 171890); Pesarattu serving fixed to 60 g on production (hand edit, kept by re-seeds).

## Tests
- Skill scripts 19/19 (`python3 -m unittest test_diet_sync test_habits_sync`); backend e2e 463/463 and unit 75/75 at the schema fix.

## Follow-ups
- Criterion 3: load the 11-week plan's habits, goal and cardio through `/recommend-exercise` (production needs `PRODUCTION_ADMIN_API_KEY` in `.env` if the admin key differs from the app key).
- Criterion 4: apply the 16 Dec phase change.
- The owner's plan and `profile.md` disagree on training days (fixed Mon / Wed / Fri vs the WFH rotation) and wake time (6:00 vs 7:30); the skills follow the profile for training until the owner decides.
- Vegetarian days land near 100 g protein with the food table's dishes (the plan assumes ~120 g); non-veg or egg days make up the week.
