Complete the story $ARGUMENTS after all tests are green:

1. Add/finish `docs/workflow/<story-id>-<slug>.md` following `docs/workflow/README.md`'s required template (What was done / Affected files / Changelog / Tests / Follow-ups) — create the README's template first if it doesn't exist yet.

2. Update `docs/plan/todo.md`:
   - Check the story's box in the Execution Order checklist
   - Advance the Execution Status block (Current / Completed / Next)
   - Update the per-epic progress table
   - Also check the story's box in the epic's file (`docs/plan/epics/`) if every story in that epic is now done

3. Check off the completed Acceptance Criteria and Tasks boxes inside the story's own file (`docs/plan/stories/<story-id>-*.md`).

4. Update `README.md`'s **Progress** section if this story changes the headline status (e.g. first code landing, a major milestone completed).

5. Stage and commit **only this story's files** if the user explicitly requests a commit:
   `git add <explicit-paths> && git commit -m "add <story-id> <description> (N/N tests passing)"`
   Include: implementation + tests + this workflow log + `docs/plan/todo.md`'s updated checkboxes/Execution Status + the story's own checked-off boxes (+ `README.md` if touched).
   Do **not** `git add -A`. Do not stage unrelated dirty files, other stories, or pre-existing docs/design that this task did not change.
