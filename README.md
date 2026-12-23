# Thryve Habbit

**One checklist for staying fit: today's workout, diet and habits in one place, planned each week with an AI coach.**

<p align="center">
  <a href="brag/brag.mp4"><img src="brag/preview.gif" width="800" alt="Launch video preview: four separate fitness apps collapse into Thryve, where a workout, meals and habits are ticked off and an AI agent plans the next week"></a>
</p>
<p align="center">
  <a href="brag/brag.mp4"><b>▶ Watch the full video with sound</b></a> (41 seconds)<br>
  <sub>The plans and numbers shown are samples. Music: Sascha Ende, ende.app (<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>)</sub>
</p>

[Why](#why-i-built-this) · [How it works](#how-it-works) · [Status](#status) · [Run it locally](#run-it-locally) · [Tech stack](#tech-stack) · [Documentation](#documentation)

## Why I built this

I wanted to stay fit and lose weight, and I tried the popular apps, including HealthifyMe and MyFitnessPal. None of them kept me motivated. I needed one app to log my diet, another for my workouts, another for my habits, and Instagram to learn the exercises. Jumping between them was distracting, and it wasn't moving me towards my goal.

So I built the one app I wanted.

## How it works

**The AI plans. The app is the to-do list.** An AI agent such as Claude or ChatGPT helps prepare the plan. Thryve shows me what to do today, and I mark whether I did it.

1. **Follow the day.** Open the app, see today's workout, meals and habits, and check them off.
2. **Say why when it doesn't happen.** If I skip an exercise, I leave a reason.
3. **Review the week.** Around Saturday, the AI goes through what went well and what didn't, along with my profile, preferences and weight.
4. **Plan the next one.** It asks if I want anything different, then builds next week's plan.

The AI coach isn't part of the app. To set up your own, follow the [coach template](docs/coach-template/README.md).

### In the app

| Tab | What it's for |
|---|---|
| **Workout** | Today's exercises, with sets, reps and weight |
| **Habits** | Daily habits and their streaks |
| **Diet** | Today's meals, with calories and macros |
| **Library** | Exercises with video demos |
| **Progress** | Workout diary, weekly planner, weight log and settings |

For every screen and flow in detail, see [`docs/spec/idea.md`](docs/spec/idea.md).

## Status

- **Live and in use.** The current release is **1.2.0**. See the [changelog](CHANGELOG.md) for releases and [`docs/plan/todo.md`](docs/plan/todo.md) for progress and what's next.
- **Is it working?** To some extent, yes. I'm more consistent than I was before, mostly because a plan that isn't working can be changed the following week.
- **Who it's for.** Mainly me. Each copy serves one person, with no accounts or login.
- **Open source.** I'd like to share it so that anyone with the same problem can run their own copy. The repo is private for now: it first needs exercise data that's free to share, a licence, and a git history without personal details.

## Run it locally

Start with the web app. It runs in any browser and needs no Apple hardware.

You'll need:

- **Node.js 20.19.2 or newer.** With [nvm](https://github.com/nvm-sh/nvm), `nvm install` picks the right version.
- **[Docker](https://www.docker.com)**, to run MongoDB. You can use a MongoDB Atlas database instead and skip step 2.

Run everything from the repo root.

**1. Install the dependencies**

Turn on pnpm, which comes with Node through Corepack:

```bash
corepack enable
```

```bash
pnpm install
```

**2. Start MongoDB**

```bash
docker run -d --name thryve-mongo -p 127.0.0.1:27017:27017 -v thryve-mongo:/data/db mongo:8
```

**3. Create your settings**

```bash
cp apps/backend/.env.example apps/backend/.env
```

In `apps/backend/.env`, set:

| Setting | Value |
|---|---|
| `MONGODB_URI` | `mongodb://127.0.0.1:27017/thryve` |
| `APP_TIMEZONE` | Your timezone, such as `Europe/London`. It decides when each day starts |
| `API_KEY` | A key you generate with the command below |
| `ADMIN_API_KEY` | A second, different key |

```bash
openssl rand -hex 32
```

**4. Add exercises**

The seed command reads `dataset/catalog.json`, which isn't in the repo. Use the original exercise list instead:

```bash
cp -n dataset/massaged_excersise.json dataset/catalog.json
```

```bash
pnpm run seed:exercises
```

This data is for personal use only, so don't publish or redistribute it. You can also skip this step and add your own exercises in the admin app. The food table isn't included either, so add foods there too.

**5. Start the backend**

```bash
pnpm nx serve backend
```

**6. Start the web app in a second terminal**

```bash
pnpm nx serve pwa
```

Open http://localhost:4400, enter your `API_KEY`, and follow the setup screens.

**7. Set up your coach**

Follow the [coach template](docs/coach-template/README.md) to have an AI agent plan your first week.

<details>
<summary>Port 3000 is already in use</summary>

Set `PORT=3001` in `apps/backend/.env`, restart the backend, and start the web app with:

```bash
THRYVE_API=http://localhost:3001 pnpm nx serve pwa
```

</details>

### Go further

- [Use it on your phone, turn on reminders, or run the admin and iPhone apps](docs/development.md)
- [Run the tests](docs/development.md#tests)
- [Host it](docs/production.md)

## Tech stack

| Part | Built with |
|---|---|
| Web app (`apps/pwa`) | React, Vite. Installs to a phone's Home Screen, with Web Push reminders |
| iPhone app (`apps/ios`) | Swift, SwiftUI, Apple Health, on-device reminders |
| Admin app (`apps/admin`) | React, Vite. Runs on your computer only, for managing exercises, foods, plans, habits and goals |
| Backend (`apps/backend`) | Node.js, NestJS, TypeScript, Mongoose, MongoDB |
| API | REST, with [RFC 9457 errors](docs/standards/api.md) |
| Access | No accounts. One shared API key for the apps and a separate one for the admin app |
| Photos | Cloudflare R2 (optional) |
| Exercise videos | Streamed from their existing MP4 links |
| Repo | One monorepo using Nx and pnpm. The iPhone app is built with Xcode instead |
| Hosting | Render, MongoDB Atlas, Vercel and Firebase App Distribution. See [Production](docs/production.md) |

The apps need a connection to the backend. An Android app is planned but not started. The reasons behind these choices are in [`docs/spec/idea.md`](docs/spec/idea.md).

### Project structure

```text
apps/       pwa, ios, admin and backend
packages/   code shared between them
dataset/    exercise data
docs/       specs, plans, standards and the coach template
brag/       the launch video and its source
```

## Documentation

| Doc | What's in it |
|---|---|
| [`docs/spec/idea.md`](docs/spec/idea.md) | The vision, every screen, and how they connect |
| [`docs/spec/spec.md`](docs/spec/spec.md) | Detailed feature specs |
| [`docs/spec/design-system.md`](docs/spec/design-system.md) | Colours, type, spacing and components |
| [`docs/development.md`](docs/development.md) | Running each app, tests and exercise data |
| [`docs/production.md`](docs/production.md) | Hosting, deploying and releasing |
| [`docs/coach-template/`](docs/coach-template/README.md) | Building your own AI coach |
| [`docs/plan/`](docs/plan/todo.md) | Epics, stories and progress |
| [`docs/workflow/`](docs/workflow/README.md) | A log of every completed step |
| [`docs/standards/`](docs/standards/) | Engineering standards for each part of the stack |
| [`AGENTS.md`](AGENTS.md) | How AI coding agents work in this repo |
