Complete the step $ARGUMENTS after all tests are green:

1. Add/finish `docs/workflow/<step-id>-<slug>.md` following `docs/workflow/README.md`'s required template (What was done / Affected files / Changelog / Tests / Follow-ups) — create the README's template first if it doesn't exist yet.

2. Update `docs/plan/build-plan.md`:
   - Check the step's box in the Todo List
   - Advance the Execution Status block (Current / Completed / Next)
   - Create this plan doc first if it doesn't exist yet

3. Update `README.md`'s **Progress** section if this step changes the headline status (e.g. first code landing, a major milestone completed).

4. Stage and commit **only this step's files** if the user explicitly requests a commit:
   `git add <explicit-paths> && git commit -m "add <step-id> <description> (N/N tests passing)"`
   Include: implementation + tests + this workflow log + the build plan's updated checkboxes/Execution Status (+ `README.md` if touched).
   Do **not** `git add -A`. Do not stage unrelated dirty files, other steps, or pre-existing docs/design that this task did not change.
