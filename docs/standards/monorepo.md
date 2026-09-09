# Monorepo Standard (Nx + pnpm)

Generic reference for any project using this repo's Nx/pnpm monorepo convention. Project-specific facts — which apps actually exist, exact folder names, hosting — live in that project's `README.md`; this doc covers the reusable shape and commands.

## 1. Tooling: Nx

| Feature | Nx | Turborepo | pnpm Workspaces (alone) |
|---|---|---|---|
| TypeScript support | Excellent | Excellent | Native |
| Build/test caching (local + remote) | Yes | Yes | No |
| Affected-only commands | Yes | Yes (limited) | No |
| Code generators/plugins | Yes (`nx g ...`) | No | No |
| Dependency graph visualization | Yes (`nx graph`) | Partial | No |

Nx is the default choice for a TypeScript-only workspace (backend + optionally a web frontend, sharing types) — it gives caching, affected-command scoping, and generators without a second language runtime to manage. `pnpm` is the package manager regardless of build-tool choice.

## 2. Folder Structure (generic shape)

```
<repo>/
├── apps/                        # every application in the repo, Nx-managed or not — see README.md's
│   │                             #   Repo layout for exactly which of these exist and where
│   ├── backend/                 #   Nx-managed (or a top-level `backend/` at the repo root instead —
│   ├── frontend/                #   Nx-managed  README.md says which layout this project uses)
│   ├── ios/                     #   native iOS client, if this project has one — own Xcode tooling,
│   │                             #     NOT part of the Nx graph (docs/standards/ios.md)
│   └── android/                 #   native Android client, if this project has one — own Gradle
│                                 #     tooling, NOT part of the Nx graph (docs/standards/android.md)
├── packages/
│   └── shared-types/            # types shared by backend DTOs and any frontend API layer
├── infra/                       # local dev infra (e.g. docker-compose for a local DB)
├── scripts/                     # repo automation (module generators, seeders)
├── docs/                        # this documentation tree
├── nx.json                      # Nx workspace config — task defaults, named inputs, caching
├── tsconfig.base.json           # shared TS config + path aliases (`@shared-types`, etc.)
└── package.json                 # root scripts, dev dependencies (Nx, ESLint, Prettier, TypeScript)
```

Native apps (iOS/Android, or anything else with its own build tooling) can live under `apps/` alongside the Nx-managed ones — Nx simply won't discover a project there without a `project.json`/inferred config it recognizes, so they're organizationally grouped with the other apps but **not** part of the Nx graph. Some projects instead keep them as top-level siblings of `apps/` rather than nested inside it — either is fine, `README.md`'s Repo layout says which this project uses. Either way, build/test native apps with their own tooling (Xcode/Gradle), not `nx` — see `docs/standards/ios.md`/`android.md`.

## 3. Local Environment

- **Node version pinning**: an `.nvmrc`/Volta `engines` field at the repo root; use `nvm use` or Volta's auto-switch before running anything.
- **Package manager**: `pnpm` — enable via `corepack enable`, then `pnpm install` at the root installs every app/package in one pass.
- **Local service dependencies** (a database, cache, queue): a `docker-compose.yml` under `infra/` for anything a backend app needs locally, so no one needs services installed on bare metal. Point the app's `.env` at a hosted equivalent instead if that's simpler for the project.
- **Env files**: each app loads its own `.env` (copied from a checked-in `.env.example`) — there's no shared root `.env` unless every app's variables genuinely overlap.

### Suggested one-time setup script

```bash
#!/bin/bash
set -e
# 1. Correct Node version (nvm/Volta)
# 2. corepack enable && corepack prepare pnpm@latest --activate
# 3. pnpm install
# 4. Start any local infra: docker compose -f infra/docker-compose.yml up -d
# 5. Copy .env.example → .env per app, fill in secrets
# 6. Apply any pending DB migrations/index setup
# 7. pnpm run dev  (or nx run-many -t serve)
```

## 4. Common Commands

### Development
```bash
nx serve <app>              # run one app (e.g. nx serve backend)
nx run-many -t serve         # run every app with a serve target
```

### Testing
```bash
nx test <app>                 # unit tests
nx run <app>:test-e2e         # e2e tests, if the app has that target
nx run-many -t test            # every project's tests
nx affected -t test            # only projects affected by the current diff
```

### Code quality
```bash
nx run-many -t lint
nx affected -t lint
nx format:write                # Prettier across the workspace
nx run-many -t typecheck        # or `tsc --noEmit` per app, depending on setup
```

### Build
```bash
nx build <app>
nx run-many -t build
```

### Dependency graph
```bash
nx graph                       # visualize the whole project graph
nx graph --affected             # only what the current diff touches
nx show project <app>           # a single project's config/targets
```

### Cache
```bash
nx reset                        # clear the local Nx cache when something looks stale
```

## 5. Module/Code Generation

- Prefer Nx/framework generators over hand-rolled scaffolding where one exists (e.g. `nx g @nx/nest:module <name> --project=backend`), then apply this repo's own layering conventions (`docs/standards/backend.md`) on top of the generated skeleton.
- A `scripts/generate-module.ts` (or similar) is a reasonable place to codify "generator output + our conventions" as one repeatable command, if the plain generator output needs consistent follow-up edits every time.

## 6. Shared TypeScript Types

- `packages/shared-types` holds types both a backend and a frontend need — request/response shapes, enums — imported via a path alias (e.g. `@shared-types`) declared in `tsconfig.base.json`.
- Keep it thin: DTO/response shapes and enums, not business logic. A backend DTO class can implement/mirror a shared interface rather than the shared package depending on `class-validator` decorators.
- If a frontend needs backend types it doesn't otherwise share, generating a client from the backend's OpenAPI schema (`@nestjs/swagger` → `openapi-typescript` or similar) is a reasonable alternative to hand-syncing types.

## 7. Task Pipelines (`nx.json`)

- `targetDefaults` sets dependency order once (e.g. `build` depends on `^build`) instead of repeating it per project.
- `namedInputs` scope what invalidates the cache for a given target (source files vs. also config files) — keep `test`/`lint` from re-running just because an unrelated app's file changed.
- Per-app `project.json` (or inferred targets via a plugin like `@nx/nest`/`@nx/vite`) defines that app's own `serve`/`build`/`test`/`lint` targets and their options.

## 8. CI/CD Shape

A typical pipeline: install (cached) → `nx affected -t lint test build` on the PR's diff → deploy only the apps that changed, on merge to the default branch. Use `nx affected --base=<default-branch>` (or the CI provider's Nx-aware equivalent) rather than running every app's tasks on every push.

## 9. Troubleshooting

- **Stale/incorrect cache**: `nx reset`, then retry.
- **A DB/service connection fails locally**: confirm the local infra container is running and the app's `.env` points at it, not a stale remote URL.
- **Type drift between a backend and a frontend**: update `packages/shared-types` (or regenerate the OpenAPI client) in the same change as the DTO edit that caused the drift.
- **Import/path-alias errors**: check `tsconfig.base.json`'s `paths` map and that the referencing app's own `tsconfig.json` extends it.

## 10. Reference

- `docs/standards/backend.md` — backend layering conventions this workspace's `apps/backend` (or equivalent) follows
- `docs/standards/frontend.md` — frontend conventions, if this project has a web app
- `docs/standards/api.md` — response/error shapes shared types are built from
- `README.md` — this project's actual Repo layout and which of the above apply
