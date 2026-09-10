# 09 — Library Tab Data Reconciliation

## What was done

Prompted by the user mentioning real exercise data was already available ("our own mongodb... you can find the exercise data sets on dataset folder"), inspected the actual dataset (`dataset/massaged_excersise.json`, 5,125 exercise records, plus `body_parts.json`/`equipment.json`/`muscles.json`/`synergist_muscles.json` lookup tables) against what `idea.md` already documented for the Library/Exercise Video Demo screens — written earlier purely from the Stitch design mock. Found several real mismatches and resolved each:

- **Data ownership confirmed**: seeded into our own MongoDB (not called live from an external API), read-only in-app (no create/edit/delete UI for exercises), reseedable later if the source dataset changes.
- **Filter-chip taxonomy replaced**: the Stitch mock's 6 chips (`ALL/CHEST/BACK/LEGS/ARMS/SHOULDERS/CARDIO`) don't match the real `body_parts` field, which has 15 actual categories in use (Hips, Waist, Back, Upper Arms, Shoulders, Chest, Thighs, Quadriceps, Biceps, Triceps, Calves, Forearms, Cardio, Hamstrings, Neck — "Legs" and "Arms" don't exist as single categories, they're split into 4–5 finer ones each). First proposed a grouped mapping back down to something closer to the original 6; **user explicitly rejected grouping** — "make sure we categorize with all the body parts available on the data, not to group any on name different." Resolved: chips match the real data exactly, only the 15 categories with actual exercises (5 defined-but-empty categories excluded), **All** first and default-selected.
- **Color-coding dropped everywhere it appeared**: with 15 real categories instead of 3, per-category coloring doesn't scale. Filter chips use active/inactive styling only; per-exercise muscle-group tags (Library rows and Exercise Video Demo's category chips) are plain neutral badges. This also required updating an earlier "Progress update" callout in the Design language section that had cited Library's color-coding as a confirmed pattern — now corrected to note it didn't hold up.
- **Three content fields dropped entirely**: Description, Instructions, and Key Tips are **0% populated** across all 5,125 records — not partially missing, completely absent. These sections are removed from Exercise Video Demo rather than rendered empty.
- **Two content fields drop per-exercise when missing**: video (`video_url`, absent for ~41.6%/2,131 exercises) and Target Muscles (`target_muscles`, absent for ~14%/723 exercises) each simply omit their section on Exercise Video Demo when the exercise's data doesn't have them — confirmed this is purely a display omission, exercises stay fully browsable/searchable/addable either way.
- **No filtering by `exercise_type`**: the dataset has `weight_reps` (4,940), `duration` (143), and `distance_duration` (42) types — the latter two are cardio/timed exercises with no natural Sets/Reps/Weight, which connects to step 03's cardio-out-of-scope decision. Asked whether these should be excluded from Planner-addability; user said don't remove any — all exercises stay equally addable regardless of type.
- **`related_exercises` left unused** — the field exists in the data (a list of related exercise IDs per record) but has no UI built against it; deliberately deferred rather than designed now.

## Affected files
- `docs/spec/idea.md` — Immersive Exercise Library bullet rewritten (data ownership, real filter-chip taxonomy, dropped color-coding); Exercise Video Demo bullet rewritten (dropped Description/Instructions/Key Tips, drop-if-missing video and Target Muscles, unused `related_exercises` note); Design language section's "Progress update" callout corrected (Library color-coding no longer cited as confirmed)
- `docs/spec/spec.md` — new `## 09 — Library Tab Data Reconciliation` section; index updated
- `README.md` — Project Structure: added `dataset/` folder and `spec.md` to the doc list; Progress section: added this step, updated "next candidate" to note the spec is now mature enough for build-plan/backend-scaffold to be a reasonable next move; open flags updated
- `docs/workflow/README.md` — index updated with this step

## Changelog
- Inspected `dataset/massaged_excersise.json` and its lookup tables (record counts, field completeness, `body_parts`/`exercise_type` distributions)
- Rewrote the Immersive Exercise Library bullet in `idea.md`: data ownership, 15-category filter-chip taxonomy (All default-selected), dropped color-coding
- Rewrote the Exercise Video Demo bullet in `idea.md`: dropped Description/Instructions/Key Tips; video and Target Muscles now drop-if-missing; noted `related_exercises` as unused
- Corrected the Design language section's stale "Library color-coding confirmed" callout
- Added `## 09 —` section to `docs/spec/spec.md`, with index entry
- Updated `README.md` Project Structure, Progress, and open-flags sections
- Updated `docs/workflow/README.md` index

## Tests
`N/A` — spec/documentation step, no application code exists yet.

## Follow-ups

With this step, the Habits/Library/Workout gap-closing pass is complete across all three tabs. Remaining open items:
1. Icon/brand-name inconsistencies in the Stitch source — lowest priority, cosmetic only, the one item left from the original open-flags list.
2. **`equipments` field** — present in the dataset (with its own `equipment.json` lookup table) but not discussed this pass; no UI currently planned against it. Worth a look if equipment-based filtering/display becomes wanted.
3. **`sortPriority` field** — present but unaddressed; default list-ordering behavior for the Library wasn't specified.
4. **Reseed mechanism** — how/when a dataset refresh actually gets imported (manual script, admin command, etc.) is a backend implementation detail, not decided here.
5. Smaller deferred items from steps 05–08 (backend/data-architecture questions, exact copy/timing details) — see each step's own Follow-ups.

**Next session:** given the spec is now quite mature across all four tabs (Workout, Habits, Library fully reconciled; Progress tab still has its own "Gap to flag" — empty Performance section — from the original pass, not yet revisited), a reasonable next move is either (a) the low-priority icon/brand-name cosmetic pass, or (b) starting `docs/plan/build-plan.md` and the first real build step — NestJS backend scaffold + MongoDB Atlas + health-check, including a seed script for this dataset.
