# 00-02 — Backend Application Scaffold & Health Check

## What was done
Scaffolded the actual `backend/` NestJS app per `docs/standards/backend.md`'s layered folder structure (`core/config`, `core/database`, `core/exceptions`, `core/interceptors`, `core/middleware`, `modules/`) and proved the whole chain — env config → DB connection → global pipes/interceptor/filter → response shape — end-to-end via a real `GET /api/health` endpoint, in both the DB-connected and DB-unreachable cases.

Generated via `nx g @nx/nest:application backend`, then adjusted to match this repo's own conventions rather than Nx's newer defaults: the generator's split `backend-e2e` project was removed in favor of the documented `backend/test/*.e2e-spec.ts` + `nx run backend:test-e2e` layout (AGENTS.md/backend.md), and the default `src/app/app.module.ts` nesting was flattened to `src/app.module.ts` to match backend.md's folder tree literally.

The Mongoose connection uses `lazyConnection: true` so the app boots and serves `/health` (correctly reporting the outage) even when MongoDB is down, rather than blocking bootstrap on connectivity or crash-looping. `/health` uses `@nestjs/terminus`'s `MongooseHealthIndicator` for the actual up/down check, but the controller maps that into the story's exact required shape (`{status, db}`) rather than returning Terminus's own `{status, info, error, details}` aggregate shape.

E2E tests use `mongodb-memory-server` (a real, locally-cached `mongod`, no Docker/Atlas needed) for the "connected" case, and close that same live connection mid-test to exercise the "unreachable" 503 path — no second app instance or bad-URI juggling needed. This sidestepped a real gotcha: `ConfigModule.forRoot()` inside a `@Module` decorator evaluates *eagerly, at import time* (not lazily at `.compile()`), and Nx auto-loads `backend/.env` into `process.env` before any task even runs — so the test sets `process.env.MONGODB_URI`/`NODE_ENV` and only then dynamically `import()`s `AppModule`, rather than using a static top-level import (which TypeScript always hoists above other code, running the decorator — and its Joi validation — before any test setup could take effect).

All 5 Acceptance Criteria were verified live: `nx serve backend` booted against the user's real MongoDB Atlas SRV connection string, `GET /api/health` returned `200 {"data":{"status":"ok","db":"connected"}}`, and a `GET` to a non-existent route confirmed the RFC 9457 filter and request-ID middleware apply globally (not just to `/health`).

## Affected files
- `backend/src/app.module.ts` — root module: wires `ConfigModule` (env-validated via Joi), `DatabaseModule`, `HealthModule`, and the request-ID middleware for all routes
- `backend/src/main.ts` — bootstrap entry point, delegates global wiring to `core/bootstrap.ts`
- `backend/src/core/bootstrap.ts` — new; `configureApp(app)` helper (global prefix `api`, `ValidationPipe({whitelist:true})`, `ResponseInterceptor`, `HttpExceptionFilter`) shared by `main.ts` and the e2e test bootstrap, so both exercise identical app-level wiring (AC4)
- `backend/src/core/config/configuration.ts`, `validation.schema.ts` — typed env config + Joi validation schema (`NODE_ENV`, `PORT`, `MONGODB_URI` required, must match `mongodb(+srv)?` scheme)
- `backend/src/core/database/database.module.ts` — `@Global()` module wrapping `MongooseModule.forRootAsync`; `lazyConnection: true` + `serverSelectionTimeoutMS: 5000` so a down DB doesn't block/crash boot
- `backend/src/core/exceptions/http-exception.filter.ts` — `@Catch()` global filter producing RFC 9457 Problem Details (`title`/`status`/`detail`/`instance`/`errors`/`requestId`) per `docs/standards/api.md`
- `backend/src/core/interceptors/response.interceptor.ts` — wraps every success response in `{ data }`
- `backend/src/core/middleware/request-id.middleware.ts` — generates/propagates an `X-Request-Id` header via `crypto.randomUUID()`, used by the exception filter's `requestId` field on 5xx responses
- `backend/src/modules/health/health.module.ts`, `health.controller.ts` — `GET /health`, using `@nestjs/terminus`'s `MongooseHealthIndicator.pingCheck()` mapped to the story's `{status, db}` shape; throws `ServiceUnavailableException` (→ 503 Problem Details) when down
- `backend/test/health.e2e-spec.ts` — e2e coverage for both the connected (200) and unreachable (503) cases
- `backend/test/jest-e2e.config.cts`, `backend/tsconfig.e2e.json` — dedicated e2e Jest/TS config (named to avoid the `@nx/jest` inferred-plugin's `jest.config.*` auto-detection glob, so it doesn't collide with the unit-test `test` target)
- `backend/project.json` — added the `test-e2e` target (`@nx/jest:jest` executor)
- `backend/.env.example`, `.env.test.example` (tracked) — documented env shape; `.env`, `.env.test` (gitignored, not committed) — real/local values, `.env`'s `MONGODB_URI` filled in by the user with their Atlas SRV string
- `backend/{tsconfig.json,tsconfig.app.json,tsconfig.spec.json,webpack.config.js,eslint.config.mjs,jest.config.cts,project.json}`, root `{eslint.config.mjs,jest.config.ts,jest.preset.js,.vscode/launch.json}` — generator scaffolding, kept as-is
- `package.json` — added `@nestjs/*` (common/core/config/mongoose/platform-express/terminus/testing/schematics), `mongoose`, `class-validator`, `class-transformer`, `joi`; dev: `@nx/nest`, `@nx/jest`, `@nx/js`, `@nx/node`, `@nx/web`, `@nx/webpack`, `@nx/eslint*`, `eslint`+plugins, `jest`+`ts-jest`, `webpack`+`webpack-cli`+`webpack-dev-server`, `supertest`, `@types/supertest`, `@types/express`, `mongodb-memory-server`; `typescript` bumped `5.7.3` → `5.9.3`; also added convenience root scripts (`serve:backend`, `build:backend`, `test:backend`, `test:backend:e2e`, `test:backend:all`, `lint:backend`)
- `pnpm-workspace.yaml` — added `@parcel/watcher`, `unrs-resolver`, `mongodb-memory-server` to `onlyBuiltDependencies`
- `nx.json` — removed the now-stale `backend-e2e` exclude from the `@nx/jest` plugin config (that project no longer exists); `analytics: false` appended by the Nx CLI itself

## Changelog
- `nx g @nx/nest:application backend --unitTestRunner=jest --e2eTestRunner=jest --linter=eslint --formatter=prettier --strict=true --useProjectJson=true` — generator bumped `typescript` to `7.0.2` as a side effect; re-pinned to `5.9.3` (meets `@nx/nest`'s `>=5.8.0` floor without jumping to the unproven-for-Nest `6.x`/`7.x` native-compiler lines)
- Deleted the generated `backend-e2e/` project and the default hello-world `app.controller.ts`/`app.service.ts` (+ specs) — not part of this story's scope
- Moved `src/app/app.module.ts` → `src/app.module.ts` to match `docs/standards/backend.md`'s documented tree
- Installed `@nestjs/config@4.0.4`, `@nestjs/mongoose@11.0.4`, `mongoose@9.9.5`, `@nestjs/terminus@11.1.1`, `class-validator@0.15.1`, `class-transformer@0.5.1`, `joi@18.2.8` (versions cross-checked against Nest 11's actual peer ranges)
- Built `core/config`, `core/database`, `core/exceptions`, `core/interceptors`, `core/middleware`, `modules/health`, `core/bootstrap.ts`
- First attempt used `uuid@14` for request IDs — ESM-only, broke Jest's CJS transform (`SyntaxError: Unexpected token 'export'`); swapped to `crypto.randomUUID()` (Node built-in, zero dependency)
- First e2e-test design used two separate `AppModule` instances (one per Mongo URI) via static top-level import — failed with a Joi validation error because `ConfigModule.forRoot()` evaluates at `@Module` decoration/import time, before any `beforeAll` mutation of `process.env`, and Nx auto-loads `backend/.env`'s placeholder value into `process.env` before the task starts. Fixed by setting env vars then dynamically `import()`-ing `AppModule` inside `beforeAll`, and by sharing one running app across both test cases (closing the live connection to simulate "unreachable" instead of standing up a second app)
- `nx run backend:test-e2e` → both tests green
- `nx run-many -t lint test test-e2e` → all clean
- `nx build backend` → compiles clean
- User added their real MongoDB Atlas SRV connection string to `backend/.env` (gitignored)
- `nx serve backend` → booted clean against real Atlas; `curl /api/health` → `200 {"data":{"status":"ok","db":"connected"}}`; a request to a nonexistent route confirmed the RFC 9457 filter + `X-Request-Id` header apply globally
- Fixed an Express 5/`path-to-regexp` v8 warning: `forRoutes('*')` → `forRoutes({ path: '*path', method: RequestMethod.ALL })`
- Re-verified e2e suite and live `/api/health` after the fix — both still green
- Updated root `package.json` scripts per user request: `serve:backend`, `build:backend`, `test:backend`, `test:backend:e2e`, `test:backend:all`, `lint:backend`
- User confirmed all Acceptance Criteria working live

## Tests
- `2/2 e2e passing` (`backend/test/health.e2e-spec.ts` — connected/200 and unreachable/503 cases)
- `nx test backend` — 0 unit tests (`passWithNoTests: true`); no service/repository logic exists yet to unit-test in isolation — this story is core infra + one controller, fully covered by the e2e spec
- `nx run-many -t lint` — clean
- `nx build backend` — compiles clean
- Live verification: `nx serve backend` against real MongoDB Atlas, `GET /api/health` → `200`, a 404 route → RFC 9457 Problem Details with `X-Request-Id`

## Follow-ups
- `core/exceptions/http-exception.filter.ts` and `core/interceptors/response.interceptor.ts` are currently exercised only via `/health`'s success/failure paths (200, 503, and an ad-hoc 404 check) — no dedicated unit tests yet. Add them when the first feature module needs a case `/health` doesn't cover (e.g. a validation-error 400 with the `errors` array populated).
- `core/exceptions/custom-exceptions.ts` (domain-specific exception classes, per `backend.md`'s folder tree) doesn't exist yet — no domain exceptions were needed for this story. Add when the first feature module needs one, rather than speculatively now.
- `backend/.env.test`'s `MONGODB_URI` is a real Atlas SRV string (user-provided) even though it's a documented fallback-only value never actually reached by the automated e2e suite (which always overrides it via `mongodb-memory-server`) — harmless since the file is gitignored, but worth knowing it's unused in practice.
- The `@nx/jest:jest` executor used for `test`/`test-e2e` is flagged deprecated by Nx (removal in Nx v24), with a suggested migration to `@nx/jest/plugin` inferred targets (`nx g @nx/jest:convert-to-inferred`). Not migrated now to avoid scope creep on a story that's otherwise green; worth doing as a standalone housekeeping pass before Nx v24.
- Global `nx@23.2.1` install (from step 00-01's follow-up) remains machine-local; still applies here since `nx serve backend` etc. depend on bare `nx` resolving.
- Backend hosting is decided as a self-hosted VPS (per README's Tech Stack) — this story only proves local dev boot against Atlas; no deploy pipeline/Dockerfile exists yet, which is correctly out of scope until a story asks for it.

## Related
- Depends on [00-01 — Nx/pnpm Monorepo Workspace Initialized](./00-01-nx-pnpm-workspace.md)
