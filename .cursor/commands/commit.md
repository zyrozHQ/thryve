Complete the story $ARGUMENTS after all tests are green:

1. Complete the existing workflow log at `docs/knowledgebase/workflows/YYYY-MM-DD-<story-id>-<slug>.md`
   (create from `_template.md` only if missing). Fill every section. Set **Status:** `completed`. Clear or mark **Handoff / Resume** as done.

2. Update `docs/pm/stories/todo.md`:
   - Mark the story row `[x]`
   - Increment the **Progress** counter at the bottom

3. Stage and commit **only this story’s files** if the user explicitly requests a commit:
   `git add <explicit-paths> && git commit -m "add <story-id> <description> (N/N tests passing)"`
   Include: implementation + tests + this workflow log + `todo.md` (and the matching `Sxx-*.md` checkboxes).
   Do **not** `git add -A`. Do not stage unrelated dirty files, other stories, or pre-existing docs/design that this task did not change.
