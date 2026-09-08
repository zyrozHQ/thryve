# Preheat — start every new session with this command (`/preheat`)

Load a **simple project context**, then **resume work** if a workflow is already in progress.

## Project context (always state this first, briefly)

Digital Closet is a private-beta household wardrobe app. One login; the account holder manages up to 5 isolated family closets. Spec is `docs/knowledgebase/spec.md`; vision is `docs/idea.md`; backlog is `docs/pm/`. Stack: Nx · NestJS + MongoDB · Expo (iOS + Android).

Do not dump those files into the reply — read them, then give a short ready summary.

## Steps

1. Read `AGENTS.md` (or `CLAUDE.md` — same file) — TDD, patterns, gotchas.
2. Skim `docs/knowledgebase/spec.md` (and `docs/idea.md` only if needed for the next item).
3. Scan `docs/knowledgebase/workflows/*.md` (skip `_template.md`) for `**Status:** in-progress`.
4. Scan `docs/pm/stories/todo.md` for a technical task that is **partially** checked (some sub-tasks `[x]`, story or remaining sub-tasks still `[ ]`). Treat that as in progress even if no log exists yet.
5. Run `git log --oneline -5` and `git status -sb`.

### Resume rules (do this before proposing new work)

**A. Exactly one in-progress workflow** (log `in-progress`, and/or one partial todo item, same story)

- Read that workflow file and the matching `docs/pm/stories/Sxx-*.md`.
- Continue it: restore the plan, files touched, and **Handoff / Resume** next action.
- Do **not** ask whether to start something else. Report that you are resuming, then proceed (or wait only if the handoff says blocked on the user).

**B. Two or more in-progress workflows**

- List them. Do **not** start coding.
- For each item include: Story/Task ID, title, date, log path, one-line last next-action.
- Ask which to restore and continue. Wait for the user.

**C. None in progress**

- From `todo.md`, identify the next unchecked **Txx** (technical task first) then its **Sxx**.
- Read that story file.
- Report ready summary and **wait for go-ahead**. Do not start implementing.

## Ready summary (always)

- Context: one-line product + stack reminder (from above)
- In progress: none | 1 resumed (id + title) | N listed, waiting for pick
- Progress: N/M stories on `todo.md`
- Next if idle: Txx then Sxx — title (deps met: yes/no)
- Git: branch, last commit, dirty/clean
- Ready: resuming … | waiting for which workflow … | waiting for go-ahead on Txx
