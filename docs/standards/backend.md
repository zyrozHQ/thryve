# Backend Architecture Standard (NestJS)

Generic layered-architecture reference for a NestJS + TypeScript backend, regardless of which project it's applied to. Project-specific facts — which modules actually exist, whether auth is needed, the database — live in that project's `README.md`; this doc covers the reusable shape and conventions (see also `AGENTS.md`'s Canonical Patterns for copy-pasteable code).

## Folder Structure

```
backend/                              # or apps/backend/ in a multi-app Nx workspace — see README.md
├── .env.example
├── src/
│   ├── main.ts                       # Nest bootstrap (entry point)
│   ├── app.module.ts                 # root module
│   ├── core/                         # cross-cutting infra, not feature-specific
│   │   ├── config/
│   │   │   ├── configuration.ts      # typed app config (env → config object)
│   │   │   └── validation.schema.ts  # schema for required env vars
│   │   ├── database/
│   │   │   └── database.module.ts    # DB connection setup (e.g. MongooseModule.forRootAsync)
│   │   ├── exceptions/
│   │   │   ├── http-exception.filter.ts   # global exception filter → RFC 9457 shape
│   │   │   └── custom-exceptions.ts       # domain-specific exception classes
│   │   ├── interceptors/
│   │   │   ├── response.interceptor.ts    # wraps success responses (`data`/`meta`)
│   │   │   └── logging.interceptor.ts
│   │   ├── middleware/
│   │   │   └── request-id.middleware.ts   # request ID generation/propagation
│   │   ├── decorators/
│   │   ├── pipes/
│   │   └── logger/
│   ├── modules/                      # one folder per feature — see AGENTS.md's canonical pattern
│   │   └── <feature>/
│   │       ├── schemas/<feature>.schema.ts
│   │       ├── dto/create-<feature>.dto.ts
│   │       ├── dto/update-<feature>.dto.ts
│   │       ├── <feature>.repository.ts
│   │       ├── <feature>.service.ts
│   │       ├── <feature>.controller.ts
│   │       └── <feature>.module.ts
│   └── scripts/                      # module generators, seed scripts
└── test/
    ├── app.e2e-spec.ts
    └── <feature>.e2e-spec.ts         # co-located *.spec.ts unit tests are also acceptable
```

## Design Patterns

### Repository Pattern
- One repository per feature module, wrapping the injected data-access client (e.g. a Mongoose `Model<T>`).
- Encapsulates all query logic: CRUD, pagination (`skip`/`limit` or cursor-based), soft-delete filtering, and any relation loading — never leak the underlying query builder past this layer.
- A shared `BaseRepository<T>` abstract class is worth introducing once 2–3 repositories show the same CRUD shape — don't build it speculatively before that.

### Service Layer
- One service per feature module — business logic and orchestration only, no direct DB client calls.
- Constructor-injects the repositories it needs.
- Owns multi-step/multi-document operations (transactions where atomicity matters), business-rule validation, and cross-cutting concerns like logging around a use case.
- Throws a typed exception (e.g. `NotFoundException`) when a resource should exist — never returns `null` silently past this layer.

### Dependency Injection
- Nest's built-in IoC container: `@Injectable()` + constructor injection everywhere, wired through each feature's `*.module.ts` `providers`/`exports`. No manual `new Service()`.

### DTOs
- TypeScript classes decorated with `class-validator` (validation) and `class-transformer` (serialization), documented via `@nestjs/swagger` if the project publishes an OpenAPI schema.
- `Create<Feature>Dto` (required fields), `Update<Feature>Dto` (usually `PartialType(Create<Feature>Dto)`), and a response DTO with a static `from(doc)` mapping `_id`/similar → string `id`.
- Global `ValidationPipe` with `whitelist: true` (and `forbidNonWhitelisted`/`transform` if the project wants stricter behavior) strips/rejects unknown fields.

### Layered Architecture
```
Controller (HTTP) → Service (business logic) → Repository (data access) → Schema/Model (DB)
```
Each layer only talks to the one directly below it — a controller never touches the repository, a repository never contains business rules.

## Auth (only if this project needs it)

Not every project needs authentication — check `README.md`'s Tech Stack first; a single-user app with no accounts may legitimately have none. When it does:
- JWT access (short-lived) + refresh (longer-lived, rotated) tokens via `@nestjs/jwt` + Passport strategies is the common default.
- Password hashing via `bcrypt` (cost factor ≥ 12).
- A global auth guard plus a `@Public()` decorator to opt individual routes out, rather than opting every route in individually.
- Per-resource ownership guards where a user should only reach their own data.

## Tech Stack (generic default — confirm against `README.md`)

- **Language**: TypeScript, `strict: true`, no `any` without justification
- **Runtime**: Node.js LTS
- **Framework**: NestJS
- **Database/ODM**: MongoDB + Mongoose (`@nestjs/mongoose`) — swap this section if the project's `README.md` names a different database
- **Validation/serialization**: `class-validator` + `class-transformer`
- **Config**: `@nestjs/config`, schema-validated at boot
- **Testing**: Jest (unit) + Supertest (e2e, via `@nestjs/testing`)
- **Docs**: `@nestjs/swagger` for OpenAPI, if the project publishes one
- **Background jobs** (if needed): `@nestjs/schedule` for cron-style tasks in-process; a queue (e.g. BullMQ + Redis) for retryable/async work

## Core Standards

### API responses
RFC 9457 Problem Details for errors, `{ data }`/`{ data, meta }` envelopes for success — see `docs/standards/api.md` for the full shape and status-code table.

### Database
- Primary keys: the DB's native ID type, serialized as a string `id` in API responses — never leak a raw ObjectId/UUID buffer.
- Soft deletes via a `deletedAt` timestamp field, filtered out by default at the repository layer, rather than hard deletion — unless the project has decided otherwise.
- Timestamps (`createdAt`/`updatedAt`) via the ORM's built-in option (e.g. Mongoose `{ timestamps: true }`).
- Indexes on frequently queried fields, added directly on the schema rather than as a separate migration step where the DB supports that (e.g. Mongoose `@Prop({ index: true })`).
- Structural changes ship as backward-compatible code changes on a schemaless DB; use a migration tool only for one-off data backfills or index changes, not for DDL.
- Data integrity enforced at the application layer (schema validators, DTO validation) if the DB has no foreign-key constraints of its own.

### Logging
- Structured (JSON) logs with consistent fields across modules.
- A request ID generated in middleware and propagated through async context, for correlating a request's log lines.
- Appropriate level usage: `debug`, `log`/`info`, `warn`, `error`.

### Security
- Global `ValidationPipe` on all inbound DTOs.
- Reject raw/user-controlled query operators before they reach the DB driver (e.g. Mongo's `$where`, unescaped `$regex`) — validate and type-cast all query inputs via DTOs first.
- Rate limiting (e.g. `@nestjs/throttler`) on any sensitive or expensive endpoints.
- Environment-specific CORS configuration.

## Testing Strategy

- **Unit tests**: service and repository logic in isolation, with mocked dependencies.
- **E2E tests**: full HTTP request/response cycle via Supertest, against a real test database instance (e.g. `mongodb-memory-server`, or a dedicated `.env.test` connection) — dropped/reset between test files.
- Write failing tests first (see `AGENTS.md`'s TDD workflow) — this doc defines the target shape those tests exercise.

## Deployment

- Environment-specific `.env` files, validated at boot.
- Any index/data migrations run as an explicit deploy step, not automatically on every boot.
- Health-check endpoint(s) (e.g. via `@nestjs/terminus`) covering liveness/readiness, including DB connectivity.
- Graceful shutdown (`app.enableShutdownHooks()`) for clean DB-connection/in-flight-job teardown on termination.
