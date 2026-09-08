Implement $ARGUMENTS using strict TDD:

0. Read the relevant section in `docs/knowledgebase/spec.md` (and `docs/idea.md` if unclear)
0b. Open or create the workflow log as **in-progress** at `docs/knowledgebase/workflows/YYYY-MM-DD-<story-id>-<slug>.md` using `_template.md`. Fill Summary, Approach, and **Handoff / Resume**. Keep Status `in-progress` until `/commit`. Update the handoff before pausing.
1. Write ALL failing tests in `apps/backend/test/<module>.e2e-spec.ts` first (unit tests in `src/**/*.spec.ts` if needed)
2. Run: `nx run backend:test-e2e -- --testPathPattern=<module>` → confirm red
3. Implement (module, controller, service, repository, schema, DTOs as needed)
4. Run: `nx run-many -t test -p backend` and `nx run backend:test-e2e` → confirm all N tests passing
5. Present results for user confirmation
6. Finish the workflow log (implementation notes, files table, handoff)
7. Update `docs/pm/stories/todo.md` → mark [x], increment count
8. Commit only if user asks: `add <story-id> <description> (N/N tests passing)`
