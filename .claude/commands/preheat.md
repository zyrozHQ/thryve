# Preheat — start every new session with this command (`/preheat`)

Load a **simple project context**, then **resume work** if a step is already in progress.

## Project context (always state this first, briefly)

Read `README.md`'s top sections (project name, one-line concept, Tech Stack, Progress) — that's this project's identity. Do not dump `README.md` or `docs/spec/idea.md` into the reply — read them, then give a short ready summary.

## Steps

1. Read `README.md` (project identity, tech stack, how to run/use, progress) and `AGENTS.md`/`CLAUDE.md` (TDD, patterns, gotchas) — same file.
2. Check whether `docs/plan/build-plan.md` exists.
   - If it doesn't: say so plainly — implementation hasn't started, or the plan hasn't been created yet. Skim `docs/workflow/*.md` (skip `README.md`, newest step-id first) for the last completed step's **Follow-ups** and use those as the candidate next step. Do not fabricate a plan document that isn't there.
   - If it does: read its **Execution Status** block (Current / Completed / Next) and its Todo List.
3. Skim the spec/idea doc `README.md` links to only as needed for the next item (don't re-read it wholesale every session).
4. Scan `docs/workflow/*.md` (skip `README.md`) for the most recent entry and its **Follow-ups** section.
5. Run `git log --oneline -5` and `git status -sb`.

### Resume rules (do this before proposing new work)

**A. Execution Status names a Current step** (or a workflow log's Follow-ups clearly points to one in-progress step)

- Read the matching `docs/workflow/<step-id>-*.md` if it exists.
- Continue it: restore the plan, files touched, and next action.
- Do **not** ask whether to start something else. Report that you are resuming, then proceed (or wait only if the last note says blocked on the user).

**B. Multiple plausible next steps** (several open follow-ups, or no clear Current step)

- List them. Do **not** start coding.
- For each item include: step-id (if any), title, one-line status/next-action.
- Ask which to restore and continue. Wait for the user.

**C. Nothing in progress, one clear next step**

- Identify the next unchecked step from the build plan's Todo List (or, if no build plan exists yet, the most-flagged follow-up from the latest workflow log — `README.md`'s Progress section usually already names the candidate).
- Report ready summary and **wait for go-ahead**. Do not start implementing.

## Ready summary (always)

- Context: one-line product + stack reminder (from `README.md`)
- In progress: none | 1 resumed (step-id + title) | N listed, waiting for pick
- Progress: build plan status, or "no build plan yet" if it doesn't exist
- Next if idle: step-id — title (deps/docs needed: yes/no)
- Git: branch, last commit, dirty/clean
- Ready: resuming … | waiting for which step … | waiting for go-ahead on `<step-id>`
