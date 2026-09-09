# 01 — Generic Agent Config & Standards

## What was done

This step made `.claude/`, `.cursor/`, `AGENTS.md`/`CLAUDE.md`, and `docs/standards/` reusable across projects, and fixed the fact that several of those files were still carrying content from unrelated prior projects (a leftover "Digital Closet" config, and a "Digital Wardrobe"/LMS-admin origin for some of the standards docs).

1. **`.claude/` and `.cursor/` de-contaminated.** `.cursor/rules/digital-closet.mdc` and `.cursor/rules/mobile-patterns.mdc` (React Native/Expo patterns that don't apply — this project's clients are native Swift/Kotlin) removed. `.claude/commands/` and `.cursor/commands/` (`preheat`, `tdd`, `commit`) rewritten to reference this project's actual paths (`docs/spec/idea.md`, `docs/workflow/`, `backend/`) instead of the old project's (`docs/knowledgebase/`, `apps/backend`, story-ids).
2. **`README.md` created** as the single per-project file: idea/one-liner (linking `docs/spec/idea.md`), Tech Stack table, project structure, how to run/use, documentation map, and Progress.
3. **`AGENTS.md`/`CLAUDE.md` genericized.** The Tech Stack table and product-identity text moved out in favor of "see `README.md`" pointers; the TDD workflow, gotchas, and canonical patterns stay (they're reusable engineering doctrine, not project identity) but now say explicitly they assume the Node/NestJS/Mongo default and should be swapped if `README.md`'s stack differs. `.cursor/rules/digital-closet.mdc` replaced by a generic `.cursor/rules/project-context.mdc` that does the same "read README.md first" redirect.
4. **Build-plan path genericized**: `docs/plan/thryve-habbit-build-plan.md` → `docs/plan/build-plan.md` (no project name baked into the filename), updated everywhere it was referenced. It still doesn't exist yet.
5. **`docs/standards/` fully genericized** — the whole point being every file in it is now reusable as-is in another project, with zero project-specific content:
   - Added `docs/standards/ios.md` (Swift/SwiftUI, MVVM, `@Observable`, native networking, no persistence framework by default) and `docs/standards/android.md` (Kotlin/Compose, MVVM + UDF, Hilt, Retrofit/OkHttp/kotlinx.serialization) — decided via discussion (MVVM confirmed; `@Observable` over `ObservableObject`; Hilt over manual DI; native networking over Alamofire/Ktor).
   - `backend.md` and `frontend.md` fully rewritten: both were actually documentation for a different, unrelated prior project (JWT-auth/clothing-items/outfits domain for backend.md; a 3-app React admin/student/org LMS for frontend.md) — replaced with generic `Item`/`<feature>`-based architecture references matching `AGENTS.md`'s canonical-pattern style. `frontend.md` is kept (genericized, not deleted) for reuse in a future project even though this project has no web frontend.
   - `api.md` polished (removed a raw LLM-output preamble and invalid JSON, kept the already-generic RFC 9457 content).
   - `monorepo-architecture.md` (1549 lines), `monorepo-quick-reference.md`, and `nx-guide.md` — all three covered overlapping ground and still carried the old unrelated project's specifics — **consolidated into one `docs/standards/monorepo.md`**.
6. **`design-system.md` moved out of `docs/standards/` into `docs/spec/design-system.md`** — it holds this project's actual brand values (real hex colors, real font choices), which is project data like `README.md`'s Tech Stack, not a reusable engineering pattern. All references updated.
7. **Repo-layout folder structure finalized as a single source of truth.** `docs/standards/monorepo.md` now documents the general Nx `apps/` folder tree with two named variants for native clients — nested under `apps/` (the default shown) vs. top-level siblings of `apps/` — and every other doc that mentions the repo's folder layout (`README.md`, `docs/spec/idea.md`) now points at `monorepo.md` and states only which variant this project uses ("top-level native-client folders"), instead of redrawing/re-explaining the tree independently.

## Affected files
- `.claude/commands/preheat.md`, `tdd.md`, `commit.md` — rewritten for this project's actual paths; `preheat.md` reads `README.md` for context instead of embedding it
- `.cursor/commands/preheat.md`, `tdd.md`, `commit.md` — mirrored
- `.cursor/rules/project-context.mdc` — new, replaces `digital-closet.mdc`
- `.cursor/rules/digital-closet.mdc`, `mobile-patterns.mdc` — removed
- `.cursor/rules/tdd-workflow.mdc`, `commit-scope.mdc`, `backend-gotchas.mdc`, `backend-tests.mdc`, `backend-patterns.mdc` — path/convention fixes (`apps/backend`→`backend`, `build-plan.md` rename, etc.)
- `README.md` — new
- `AGENTS.md` (symlinked as `CLAUDE.md`) — genericized per above
- `docs/standards/ios.md`, `android.md` — new
- `docs/standards/backend.md`, `frontend.md`, `api.md` — rewritten
- `docs/standards/monorepo.md` — new, consolidates and replaces `monorepo-architecture.md`, `monorepo-quick-reference.md`, `nx-guide.md` (all three removed)
- `docs/spec/design-system.md` — moved here from `docs/standards/design-system.md`
- `docs/spec/idea.md` — one stale internal link fixed, Repo-structure row reworded to name the folder-layout variant explicitly

## Changelog
- Removed `.cursor/rules/digital-closet.mdc`, `.cursor/rules/mobile-patterns.mdc`
- Rewrote `.claude/commands/*` and `.cursor/commands/*` to reference this project's actual doc paths, then to read `README.md` for identity instead of embedding it
- Added `.cursor/rules/project-context.mdc`
- Created `README.md` (idea, tech stack, structure, run/use, docs map, progress)
- Genericized `AGENTS.md`: Tech Stack table replaced with a pointer to `README.md`; product-context table updated; build-plan path renamed to `docs/plan/build-plan.md` everywhere
- Added `docs/standards/ios.md`, `docs/standards/android.md` (MVVM for both, per discussion)
- Rewrote `docs/standards/backend.md`, `docs/standards/frontend.md` generically (previously from an unrelated project)
- Polished `docs/standards/api.md`
- Consolidated `monorepo-architecture.md` + `monorepo-quick-reference.md` + `nx-guide.md` → `docs/standards/monorepo.md`; deleted the three source files
- Moved `docs/standards/design-system.md` → `docs/spec/design-system.md`; updated all references
- Updated `monorepo.md`'s folder-structure diagram to show native clients nested under `apps/` (the default, per discussion) with the top-level-siblings variant documented as the named alternative
- Removed the duplicate folder-structure tree from `README.md` in favor of a pointer to `monorepo.md` plus a one-line statement of which variant this project uses; aligned the same wording in `docs/spec/idea.md`

## Tests
`N/A` — this was an agent-config and documentation step; no application code was touched.

## Follow-ups
- `.claude/settings.json`'s `apps/backend`/`apps/mobile` permission paths still need the `backend`-only fix — blocked twice now by the permission classifier (settings-file writes require the user to apply it or grant permission).
- `docs/prompts/idea-spec.md` has its own pre-existing stale/inconsistent paths (from before this project existed) — not touched, out of this step's scope.
- `docs/plan/build-plan.md` still doesn't exist — first candidate step remains the backend scaffold (NestJS skeleton + MongoDB Atlas connection + health-check endpoint), per step 00's follow-ups.
