Implement $ARGUMENTS using strict TDD:

0. Read the relevant story file (`docs/plan/stories/<story-id>-*.md`) and the `docs/spec/idea.md` section it links to, for the screen/flow being built
1. Confirm there's no existing `docs/workflow/<story-id>-*.md` for this story already — resume in place if one exists and is only partially done, otherwise start it fresh
2. Write failing tests first in `backend/test/<module>.e2e-spec.ts` (or `*.spec.ts` for unit tests), covering the story's Acceptance Criteria
3. Run: `nx run backend:test-e2e -- --testPathPattern=<module>` → confirm red
4. Implement until green — work through the story's own Backend/iOS/Testing/Migration Tasks (module, controller, service, repository, DTOs as needed)
5. Run full suite: `nx run-many -t test -p backend`
6. Get user confirmation — including the user approving that the story's Acceptance Criteria are actually working as expected on the live app, not just tests passing
7. Add `docs/workflow/<story-id>-<slug>.md` following `docs/workflow/README.md`'s required template (What was done / Affected files / Changelog / Tests / Follow-ups) — create that template first if it doesn't exist yet
8. Update `docs/plan/todo.md` — check the story's box, advance the Execution Status block (Current/Completed/Next) — and check the story's own file's Acceptance Criteria/Tasks boxes in `docs/plan/stories/`; check the epic's box too if every one of its stories is now done
9. Commit only if the user asks: `add <story-id> <description> (N/N tests passing)`

Never skip steps. Never commit before the full suite is green.
