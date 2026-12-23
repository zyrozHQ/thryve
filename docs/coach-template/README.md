# Build your own Thryve coach

Thryve is the checklist. The coach is an AI agent that reviews your week, asks what you want next, and writes the new plan into the app. This folder has everything you need to set one up.

| File | What it is |
|---|---|
| [`SKILL.md`](SKILL.md) | The coach's instructions |
| [`profile.example.md`](profile.example.md) | A blank profile to fill in: goal, schedule, equipment, food, health limits |
| [`thryve.py`](thryve.py) | A small script the coach uses to read your week and save plans (Python 3.9+, nothing to install) |
| [`.env.example`](.env.example) | Your Thryve address and keys |

## Before you start

- A running Thryve backend with exercises loaded.
- An AI agent that can read files and run commands, such as Claude Code. A plain chat window can still suggest a plan, but it can't save it to the app.

## Set it up

From the repo root, copy the template:

```bash
mkdir -p .claude/skills && cp -R docs/coach-template .claude/skills/thryve-coach
```

Create your private profile and settings:

```bash
cd .claude/skills/thryve-coach && cp profile.example.md profile.md && cp .env.example .env
```

Then:

1. Fill in `profile.md`. Delete anything you don't want to share with your AI provider.
2. Fill in `.env`. The keys must match your backend's `API_KEY` and `ADMIN_API_KEY`. Leave them blank if your local backend has none.
3. Check the connection from the repo root:

```bash
python3 .claude/skills/thryve-coach/thryve.py exercises "squat"
```

Using another agent? Ask it to read `SKILL.md` and follow it.

## Use it

In Claude Code, run `/thryve-coach` around the end of your week. It will:

1. Read the week: what you did, what you skipped and why, meals, habits and weight.
2. Tell you what went well and what didn't.
3. Ask what you want to change.
4. Show you the new plan, and save it only after you say yes.

## Keep it private

`profile.md`, `plan.md` and `.env` are git-ignored inside `.claude/skills/`. Your profile and weekly review are sent to whichever AI provider you use.

## Make it yours

- **How it coaches:** edit "Planning rules" in `SKILL.md`.
- **What it can do:** the script saves workouts, meals and habits. Weight goals and food rules can be added through `PUT /admin/goal` and `PUT /admin/diet/rules`.
- **A fixed programme:** put it in a `plan.md` next to `SKILL.md` and the coach will follow it.

The coach offers general fitness planning, not medical advice.
