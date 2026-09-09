Implement $ARGUMENTS using strict TDD:

0. Read the relevant section in `docs/spec/idea.md` for the screen/flow being built
1. Confirm there's no existing `docs/workflow/<step-id>-*.md` for this step already — resume in place if one exists and is only partially done, otherwise start it fresh
2. Write failing tests first in `backend/test/<module>.e2e-spec.ts` (or `*.spec.ts` for unit tests)
3. Run: `nx run backend:test-e2e -- --testPathPattern=<module>` → confirm red
4. Implement until green (module, controller, service, repository, DTOs as needed)
5. Run full suite: `nx run-many -t test -p backend`
6. Get user confirmation — including the user approving that the intended step's/task's/subtask's behavior is working as expected
7. Add `docs/workflow/<step-id>-<slug>.md` following `docs/workflow/README.md`'s required template (What was done / Affected files / Changelog / Tests / Follow-ups) — create that template first if it doesn't exist yet
8. Update `docs/plan/build-plan.md` — check the step's box in the Todo List, advance the Execution Status block (Current/Completed/Next) — create this plan doc first if it doesn't exist yet
9. Commit only if the user asks: `add <step-id> <description> (N/N tests passing)`

Never skip steps. Never commit before the full suite is green.
