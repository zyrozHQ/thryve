# 02 — Testing Standard

## What was done

`docs/prompts/testing.md` was a 1500+ line "Testing Strategy Prompt Template" left over from an unrelated prior project (a "VISTA AI LMS platform" with React/Next.js, FastAPI, PostgreSQL) — same class of contamination step 01 already found and cleaned out of `docs/standards/`. It didn't belong in this project and wasn't generic (hardcoded to a specific stack, and even to that other project's domain models).

Replaced it with `docs/standards/testing.md`: a generic, language/framework-agnostic TDD standard, built by reading both `AGENTS.md`'s "Development Workflow (TDD — Mandatory, backend)" section and `.claude/commands/tdd.md`/`.cursor/commands/tdd.md` (identical) and factoring out the parts of that cycle that are true regardless of stack — versus the parts that are this project's current Node/NestJS instantiation of it. The new doc covers: the generic 0–10 step red-green-refactor cycle, the test pyramid, test categories (only include what the project's risk profile calls for), generic file/naming conventions parametrized per stack, test independence/determinism rules, test data guidance, anti-patterns, and a "per-stack instantiation" checklist for what each platform's own standard doc should define concretely.

`AGENTS.md`'s TDD section now states explicitly that it's the Node/NestJS instantiation of the generic cycle in `docs/standards/testing.md`, rather than duplicating cycle-shape knowledge implicitly. `docs/standards/testing.md` was added to the Engineering standards list and Project Structure section in `AGENTS.md`, and to the standards table in `README.md`.

## Affected files
- `docs/standards/testing.md` — new: generic TDD cycle + testing conventions
- `docs/prompts/testing.md` — removed (stale, unrelated-project content, fully superseded)
- `AGENTS.md` (symlinked as `CLAUDE.md`) — added `testing.md` to the Engineering standards list and Project Structure section; TDD workflow section now states it instantiates `docs/standards/testing.md`'s generic cycle for this project's current backend stack
- `README.md` — added `docs/standards/testing.md` row to the standards table
- `docs/workflow/README.md` — index updated with this step

## Changelog
- Removed `docs/prompts/testing.md`
- Added `docs/standards/testing.md`
- Updated `AGENTS.md`: Engineering standards list, Project Structure list, TDD workflow section intro
- Updated `README.md`: Documentation table
- Updated `docs/workflow/README.md`: index

## Tests
`N/A` — documentation-only step, no application code exists yet.

## Follow-ups
- iOS/Android don't yet have a concrete "per-stack instantiation" of the generic cycle (`AGENTS.md` already flags this: XCTest/Swift Testing and JUnit/Espresso are named as the eventual equivalent loop, but not yet written out). Fill in once those platforms start writing tests.
- `docs/prompts/idea-spec.md` and `docs/prompts/spec-plan.md` weren't touched — out of this step's scope (idea-spec.md's own stale-path issue was already flagged as out-of-scope in step 01).
