# 04 — Exercise Planner Add-Exercise Flow

## What was done

Ran `docs/prompts/idea-spec.md`'s "ask one question at a time" interview process against the next flagged gap from step 03's Follow-ups: the Exercise Planner's floating **+** button, previously documented only as "presumably to add another exercise to the selected day, likely pulling from the Library." Worked through the flow one product decision at a time:

- **+** pushes the **Exercise Library** on top of the Planner as a stacked screen (same search bar, filter chips, full list as the Library tab) — explicitly *not* a bottom-tab switch.
- Tapping a row opens the shared **Exercise Video Demo** screen, whose add CTA is now **three-way context-sensitive**: "Add to Current Workout" from the Library tab directly (existing behavior), suppressed entirely from Today's Exercise List (existing behavior), and a new third case — **"Add to [Day]'s Plan"** (e.g. "Add to Friday's Plan") when reached via the Planner's + button, since the day being edited may not be today at all.
- **Duplicates are blocked**: if the exercise is already in the selected day's plan, the CTA shows disabled/relabeled up front (e.g. "Already in Friday's Plan") rather than allowing the tap and failing after.
- Confirming the add inserts the exercise at the **end** of the day's list (no reordering) with **placeholder values** (3 sets / 10 reps / — weight) — Sets/Reps/Weight aren't collected at add-time since the Library/Exercise Video Demo screens are pure reference views with no such fields.
- After adding, the flow returns to the **Library list** (not the Planner) with a brief confirmation, so the user can add several exercises to the day in one visit; a back button on the Library screen returns to the Planner when done.
- Back on the Planner card, tapping the Sets/Reps/Weight stat grid makes it **editable in place** — the new inline-edit interaction that lets the user replace the placeholder values with real ones (previously the card only had a confirmed DELETE button, no edit path at all).

Each decision was driven by a "what's more user-friendly" framing where two options were live (e.g. add-and-return-to-Planner vs. add-and-keep-browsing-Library — chose the latter since building a day's plan is inherently multi-exercise, and a full round-trip per exercise would be repetitive).

**Process change, mid-step:** the user flagged that the interview's stated end goal — "a detailed specification I can hand off to a developer" (`docs/prompts/idea-spec.md`) — wasn't being met by writing straight into `idea.md`'s terse, reconciliation-style bullets alone. Adopted a new convention as a result: `idea.md` keeps a concise per-flow summary (as before), and each interviewed flow now also gets a **formal spec** in `docs/spec/flows/<step-id>-<slug>.md` — a real developer handoff doc with Overview/Entry points/Preconditions/Flow/UI states/Edge cases/Acceptance criteria/Out of scope sections. This step is the first to produce one; `AGENTS.md` and `README.md` were updated so the convention is documented, not just followed ad hoc.

**Retrofit, same session:** user asked for step 03 (selfie/completion) to get one too, retroactively. Since no new interview was run, the 03 section is a direct extraction/restructuring of what step 03's interview already produced (`idea.md` + `docs/workflow/03-workout-completion-and-selfie-spec.md`) into the new template — no new product decisions.

**Consolidation, same session:** user then asked for a single `spec.md` instead of one file per flow. Replaced `docs/spec/flows/` (03, 04, and its README/index) with one `docs/spec/spec.md` containing both flows as `## 03 — …` / `## 04 — …` sections plus a shared index and the required section-template header at the top — same content as the per-file version, just consolidated. `idea.md`'s links, `AGENTS.md`'s Product context table, and `README.md`'s Documentation table were all repointed from `docs/spec/flows/<step-id>-*.md` to `docs/spec/spec.md#<anchor>`.

## Affected files
- `docs/spec/idea.md` — Exercise Planner bullet rewritten (add-exercise flow summary + link into `spec.md`, inline edit); Exercise Video Demo bullet rewritten (three-way conditional CTA, linked into `spec.md`); Selfie capture / Complete Workout / Workout Session Detail bullets linked into `spec.md`'s retrofitted 03 section; sitemap and full-navigation mermaid diagrams updated with the new Planner↔Library edges; full-navigation callout list expanded from three to four points
- `docs/spec/spec.md` — **new**: single consolidated feature-spec document, sections `## 03 — Workout Completion & Selfie Spec` (retrofit, no new interview) and `## 04 — Exercise Planner Add-Exercise Flow` (this step), each with Overview/Entry points/Preconditions/Flow/UI states/Edge cases/Acceptance criteria/Out of scope, plus a shared index and required-template header. Supersedes an intermediate `docs/spec/flows/` per-file layout tried and discarded within this same session.
- `AGENTS.md` (symlinked `CLAUDE.md`) — Product context table updated: `idea.md` is now the screen-catalog summary (not the sole source of detail), new `docs/spec/spec.md` row added, note added that an `idea-spec.md` interview now writes to both places
- `README.md` — Documentation table: added `docs/spec/spec.md` row; Progress section: added this step; open flags list: removed the now-resolved Planner→Library flag, renumbered the remaining two
- `docs/workflow/README.md` — index updated with this step

## Changelog
- Rewrote the Exercise Planner's + button bullet in `idea.md` with the full add-exercise flow (stacked Library screen, add/return behavior, duplicate blocking)
- Added inline-edit behavior to the Planner card's Sets/Reps/Weight stat-grid bullet
- Rewrote the Exercise Video Demo CTA bullet to document all three entry contexts
- Added `Planner -->|"+ button"| LibraryList` edge to the sitemap diagram
- Added Planner↔Library edges and a fourth explanatory callout to the full-navigation diagram
- Updated `README.md` Progress and open-flags sections
- Updated `docs/workflow/README.md` index

## Tests
`N/A` — spec/documentation step, no application code exists yet.

## Follow-ups

**Next session — resume in this order** (each via the same `docs/prompts/idea-spec.md` one-question-at-a-time interview process used in this step):

1. **Habit Protocol picker** (onboarding) — habit-card markup is missing from the Stitch source entirely, so the specific habit options/categories offered on that screen are still unconfirmed. Not addressed this pass.
2. **Icon/brand-name inconsistencies** in the Stitch source (wordmark varies per screen, tab-bar icon/color drift) — lowest priority, cosmetic/consistency-pass work rather than a product decision. Not addressed this pass.

Smaller loose ends surfaced but not interviewed this pass (low priority, worth confirming before implementation rather than blocking spec work):
- Exact toast/confirmation copy when an exercise is added from the Planner flow (e.g. "Added to Friday's plan") wasn't specified — reasonable to leave as an implementation-time copy decision.
- Whether the Library's search/filter-chip state resets each time it's reopened from the Planner's + button (vs. persisting within the session) wasn't addressed.
- No empty-state was specified for a day with zero exercises planned (Planner shows a vertical stack of cards for the selected day, but what renders before the first one is added isn't described).
