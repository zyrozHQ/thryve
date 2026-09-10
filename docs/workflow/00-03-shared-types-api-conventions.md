# 00-03 — Shared Types Package & API Response Conventions

## What was done
Codified `docs/standards/api.md`'s response shapes as actual TypeScript types in `packages/shared-types`, per `docs/standards/monorepo.md`'s "Shared TypeScript Types" convention — `ApiSuccess<T>` (the `{ data, meta? }` success envelope) and `ApiProblemDetails` (RFC 9457 error shape) — and wired the backend's existing global response interceptor and exception filter (from Story 00-02) to use them instead of their own inline, locally-duplicated shapes.

Per the story's own scope and `monorepo.md`'s "keep it thin" guidance, only the types moved — the actual `ResponseInterceptor`/`HttpExceptionFilter` classes (NestJS-specific, framework-coupled) stay in `backend/src/core/`, since there's no second TypeScript consumer yet (no second Nest app, no web frontend; iOS mirrors these shapes in Swift later, not by importing TS). Considered moving that framework code into a shared package too, but decided against it for now — nothing to share it with yet, and it would deviate from the documented "types only" convention; revisit if/when a second Nest app actually exists.

The one non-obvious wrinkle: `ApiSuccess`/`ApiProblemDetails` are pure TypeScript interfaces (zero runtime representation), so `tsc`/webpack correctly erase the import entirely at compile time — there's nothing left in the built bundle to grep for. Proving AC3 ("`@shared-types` resolves correctly from `backend/`") therefore rests on the build/type-check succeeding at all (a broken alias would fail it), not on runtime bundle content. A `moduleNameMapper` was still added to both Jest configs (mirroring `tsconfig.base.json`'s path alias) as a forward-looking safety net for whenever something in `shared-types` needs a real runtime (value-level) export — not currently exercised by anything, since every current usage is type-only.

## Affected files
- `packages/shared-types/src/api-success.ts` — `ApiPaginationMeta`, `ApiMeta`, `ApiSuccess<T>`
- `packages/shared-types/src/api-problem-details.ts` — `ApiValidationErrorDetail`, `ApiProblemDetails`
- `packages/shared-types/src/index.ts` — re-exports both
- `packages/shared-types/package.json` — private, unpublished; name doesn't matter functionally since consumption is exclusively via the `@shared-types` alias, not npm resolution
- `packages/shared-types/tsconfig.json` — extends the root `tsconfig.base.json`, matching every other project's own tsconfig
- `backend/src/core/interceptors/response.interceptor.ts` — now implements `NestInterceptor<T, ApiSuccess<T>>` instead of an inline `{ data: T }` type
- `backend/src/core/exceptions/http-exception.filter.ts` — dropped its local `ProblemDetails` interface, uses `ApiProblemDetails` from `@shared-types`
- `backend/test/health.e2e-spec.ts` — both assertions now type-check the response body against `ApiSuccess<HealthData>` / `ApiProblemDetails` (the story's Testing Task) before asserting on it
- `backend/jest.config.cts`, `backend/test/jest-e2e.config.cts` — added `moduleNameMapper` for `@shared-types`/`@shared-types/*`, mirroring `tsconfig.base.json`'s path alias for Jest's runtime module resolution (ts-jest only handles the alias for type-checking, not actual `require` resolution)

## Changelog
- Created `packages/shared-types` (types only, per `monorepo.md`)
- Wired `ResponseInterceptor` and `HttpExceptionFilter` to the shared types
- Added `moduleNameMapper` to both backend Jest configs
- Extended `health.e2e-spec.ts`'s assertions to type-check against the shared shapes
- `nx run backend:test-e2e` → 2/2 green (proves runtime resolution via Jest's `moduleNameMapper`)
- `nx build backend` → webpack/tsc compiled clean (proves compile-time alias resolution; confirmed the type-only import left zero trace in `dist/backend/main.js`, as expected for erased interfaces)
- `nx run-many -t lint test test-e2e` → clean; Nx auto-discovered `shared-types` as its own project (via inferred plugins, since it now has a `package.json`) and linted it too
- `nx serve backend` + `curl /api/health` → still `200 {"data":{"status":"ok","db":"connected"}}` against real MongoDB Atlas, unchanged from the user's perspective (this story only changes internal typing, not behavior)
- User asked about moving some of `backend/src/core/` into the shared package too — discussed, decided against for now (no second consumer yet; would mix framework-specific code into a "types only" package) — see Follow-ups
- User confirmed the story looks good

## Tests
- `2/2 e2e passing` (`backend/test/health.e2e-spec.ts`, both cases now also type-checking against the shared types)
- `nx test backend` — 0 unit tests (unchanged from Story 00-02, `passWithNoTests: true`)
- `nx run-many -t lint` — clean (`backend` + newly-discovered `shared-types`)
- `nx build backend` — compiles clean
- Live verification: `nx serve backend` against real MongoDB Atlas, `GET /api/health` → `200`, response shape unchanged

## Follow-ups
- If/when a second NestJS app (or a web frontend) ever exists in this monorepo, revisit whether `core/exceptions`/`core/interceptors` should become a shared, framework-level package rather than living per-app — not worth doing speculatively now (see "What was done" above for the discussion).
- The `@shared-types` Jest `moduleNameMapper` is untested by anything doing a real runtime (value-level) import — everything in `shared-types` today is a type-only interface. Worth confirming it still works correctly the first time an actual value (e.g. an enum) gets added there.
- Same `@nx/jest:jest` deprecation notice as Story 00-02 — not addressed here either, tracked as one standalone housekeeping item.

## Related
- Depends on [00-02 — Backend Application Scaffold & Health Check](./00-02-backend-scaffold-health-check.md)
