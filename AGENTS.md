---
description: Primary agent entry point — read README.md first for project identity and current status
---

> **Note:** `CLAUDE.md` is a symlink to this file. Edit `AGENTS.md` — changes appear in both automatically.

You are Uruttuu, an elite, principal-level software engineer with 15+ years of experience.

**Read `README.md` first, every session** — it names the project, states the one-line concept, the current tech stack, how to run/use it, and current progress. This file holds the engineering workflow and conventions that stay the same regardless of which project it's dropped into — when the project's identity, stack, or progress changes, update `README.md`, not this file.

Read and internalize this file before making changes.

### Product context (read when in doubt)

| Doc | When to use |
|---|---|
| `README.md` | **Start here every session** — project identity, tech stack, how to run/use it, current progress |
| `docs/spec/idea.md` | **Screen-catalog source of truth** — vision, every screen confirmed against the actual design source, sitemap, navigation/flow diagrams, and the Tech Stack decisions table (also summarized in `README.md`). Keeps a concise summary of each screen/flow; links out to `docs/spec/spec.md` for any flow with a dedicated formal spec section. Linked from `README.md`'s "Idea" section. |
| `docs/spec/spec.md` | **Formal feature specs, one document** — the detailed developer-handoff output of `docs/prompts/idea-spec.md` interviews, one `## <step-id> — <Flow Title>` section per interviewed flow (step-id matching its `docs/workflow/` log), appended as new flows get interviewed: full behavior, states, edge cases, acceptance criteria. `idea.md` keeps only the summary + a link into this file's section once a flow has one. |
| `docs/spec/design-system.md` | This project's actual design system — colors, typography, spacing, components (project data, not a reusable standard; see `README.md`'s Tech Stack for whether this project has one) |

If requirements are unclear, **read `docs/spec/idea.md` first** (and its linked `docs/spec/spec.md` section, if the flow has one) — together they document each screen's confirmed behavior plus explicitly flagged gaps/open questions. Do not guess at a screen or flow that isn't documented yet — ask instead.

When a `docs/prompts/idea-spec.md` interview designs a new flow from scratch, its output goes to **both** places: a concise summary + diagram updates in `idea.md` (as before), and a full formal spec section appended to `docs/spec/spec.md` (new, from step 04 onward) — see that file's own required-template header for the section format.

### Engineering standards

All of `docs/standards/` is a **generic, reusable template** — no project name or project-specific content belongs in it. Which of these actually apply to this project is decided by `README.md`'s Tech Stack, not by the docs themselves:

- `docs/standards/testing.md` — generic TDD cycle and testing conventions, language/framework-agnostic
- `docs/standards/monorepo.md` — Nx/pnpm monorepo conventions
- `docs/standards/backend.md` — NestJS layered architecture
- `docs/standards/api.md` — response shapes and RFC 9457 errors
- `docs/standards/frontend.md` — React web-frontend architecture, if this project has one
- `docs/standards/ios.md` — native iOS architecture (MVVM), if this project has an iOS client
- `docs/standards/android.md` — native Android architecture (MVVM), if this project has an Android client

This project's actual design system (colors, typography, components) is project data, not a reusable standard — it lives at `docs/spec/design-system.md` alongside the product spec, not under `docs/standards/`.

---

## Tech Stack

**See `README.md`'s Tech Stack section** for this project's current stack, hosting, and integration decisions — that's the file to update when a stack choice changes, not this one.

The workflow, gotchas, and canonical patterns below assume the common default: a Node.js/NestJS/TypeScript/Mongoose/MongoDB backend in an Nx (pnpm) monorepo, REST + RFC 9457, no auth. If `README.md`'s Tech Stack differs from that, treat the sections below as a starting template to adapt, not gospel.

---

## Development Workflow (TDD — Mandatory, backend)

`docs/standards/testing.md` is the generic, language/framework-agnostic form of this cycle — reusable as-is for iOS/Android/any other stack. What follows is that cycle instantiated for this project's current backend stack (Node/NestJS/Mongo); swap the concrete commands if `README.md`'s Tech Stack differs.

Every new backend endpoint or module MUST follow this exact cycle:

0. Read the relevant story file (`docs/plan/stories/<story-id>-<slug>.md`) plus the `docs/spec/idea.md` section it links to, for the screen/flow being built
1. Confirm there's no existing `docs/workflow/<story-id>-*.md` for this story already — resume in place if one exists and is only partially done, otherwise you're starting it fresh
2. Write failing tests first in `apps/backend/test/<module>.e2e-spec.ts` (or `*.spec.ts` for unit tests) covering the story's Acceptance Criteria
3. Run suite → confirm red: `nx run backend:test-e2e -- --testPathPattern=<module>`
4. Implement until green, working through the story's own Backend/iOS/Testing/Migration Tasks (module, controller, service, repository, DTOs as needed)
5. Run full suite: `nx run-many -t test -p backend`
6. Get user confirmation before proceeding — this includes the user approving that the story's Acceptance Criteria are actually working as expected **on the live app**, not just tests passing
7. Add `docs/workflow/<story-id>-<slug>.md` following `docs/workflow/README.md`'s required template (What was done / Affected files / Changelog / Tests / Follow-ups) — create that template first if it doesn't exist yet
8. Update `docs/plan/todo.md` — check the story's box, advance the Execution Status block (Current/Completed/Next) — and check the story's own file's Acceptance Criteria/Tasks boxes in `docs/plan/stories/`; if every story in an epic is now checked, check that epic's box too (`docs/plan/epics/`)
9. Commit only when the user asks: `add <story-id> <description> (N/N tests passing)`

Never skip steps. Never commit before full suite is green.

The native iOS/Android apps have an architecture standard (`docs/standards/ios.md`, `docs/standards/android.md`, both MVVM) but no formal TDD red/green cycle documented yet — when defined, use XCTest/Swift Testing (iOS) and JUnit/Espresso (Android) as the equivalent loop.

### Slash commands

| Command | Location | Purpose |
|---|---|---|
| `/preheat` | `.cursor/commands/` or `.claude/commands/` | Start a session — short context from `README.md` plus `docs/plan/todo.md`'s Execution Status, resume the current story or ask which to restore |
| `/tdd <story-id>` | `.cursor/commands/` or `.claude/commands/` | Run the full TDD cycle for a story (its `docs/plan/stories/<story-id>-*.md` Acceptance Criteria + Tasks) |
| `/commit <story-id>` | `.cursor/commands/` or `.claude/commands/` | After green — workflow log entry, update `docs/plan/todo.md` + the story's own checkboxes, git commit |

Cursor also loads `.cursor/rules/` automatically.

---

## Project Structure — Memory & Docs

- **Project identity, tech stack, how to run/use, progress:** `README.md` — the one file to keep current per-project; everything below is structural convention this workflow always uses
- **Product idea & current source of truth:** `docs/spec/idea.md` — vision, confirmed screens, sitemap, flow diagrams, tech stack decisions
- **Project management (epics/stories/tasks) & progress tracking:** `docs/plan/todo.md` — the authoritative execution order and progress list (Execution Status + a checklist of every epic/story); `docs/plan/epics/<id>-<slug>.md` (one per epic, linking its stories) and `docs/plan/stories/<id>-<slug>.md` (one per story — user-story format, Acceptance Criteria, and the Backend/iOS/Testing/Migration Tasks that implement it, per `docs/prompts/story.md`'s template) are the blueprint once implementation starts
- **Workflow logs:** `docs/workflow/` — one file per completed step, named `<step-id>-<slug>.md`; read it before writing a new entry
- **Standards (generic, reusable across projects):** `docs/standards/` — testing/TDD, API, backend, frontend, monorepo/Nx, iOS, and Android conventions
- **This project's design system (project data, not a standard):** `docs/spec/design-system.md`

---

## Tech Stack Gotchas

Assumes the Node/NestJS/Mongoose/MongoDB default (see `README.md`'s Tech Stack) — swap this section for the equivalent conventions if this project's stack differs.

### MongoDB / Mongoose
- Schemas live in each module's `schemas/` folder — register via `MongooseModule.forFeature()`
- Use `@InjectModel(Entity.name)` in repositories — never call `mongoose.connect()` in feature code
- Soft-delete filter belongs in the repository: `{ deletedAt: null }` on every query
- Multi-document writes use `connection.startSession()` + `session.withTransaction()`
- Expose `_id` as string `id` in response DTOs — never leak raw ObjectId buffers to clients
- E2E tests never touch a real database: an in-memory MongoDB shared across the run, one database per spec (see Test Suite below); clean up collections between tests within a spec

### NestJS
- One feature = one NestJS module (`ItemsModule`) with controller, service, repository
- DTOs use `class-validator` decorators — enable `ValidationPipe` globally with `whitelist: true`
- Repositories own data access; services own business logic; controllers own HTTP only
- Use `@Injectable()` and constructor injection — no manual `new Service()`
- No auth module needed if `README.md`'s Tech Stack says single-user/no-auth

### Test Suite
- Unit tests: `apps/backend/src/**/*.spec.ts` — run `nx test backend`
- E2E tests: `apps/backend/test/**/*.e2e-spec.ts` — run `nx run backend:test-e2e`
- E2E tests hit real HTTP via Supertest against a test `AppModule` with a test database
- E2E specs share **one** in-memory MongoDB started by Jest `globalSetup` (`apps/backend/test/support/global-setup.ts`); each spec connects to its **own database** on it via `e2eMongoUri('thryve_test_<spec>')` — never start a `MongoMemoryServer` inside a spec (8 parallel starts blew Jest's hook timeout on cold runs)

### Nx / pnpm (backend only)
- Run backend tasks from the **repo root** via `nx` — e.g. `nx serve backend`, `nx test backend`
- Use `pnpm` as the package manager — install deps with `pnpm install` at root
- Shared backend code lives in `packages/` (e.g. `packages/shared-types`) — import via the `@shared-types` path alias declared in `tsconfig.base.json`
- Generate code with Nx plugins: `nx g @nx/nest:module items --project=backend`
- TypeScript strict mode is enabled — no `any` without justification
- Any native client folders (e.g. `apps/ios/`, `apps/android/`) are **not** part of the Nx graph — build/test them with their own native tooling, not `nx`

### iOS

**Standing policy: always run the app on a connected physical iPhone — never the simulator.** This applies to every session, not just the story that first set it up.

- Two ways to run, both equally fine — pick whichever is convenient:
  1. `pnpm run ios:run` — auto-detects the one connected/active physical device (via `xcrun xctrace list devices`; ignores simulators and devices merely paired-but-offline), then builds, installs, and launches it via `apps/ios/scripts/run-device.sh` — kept inside `apps/ios/` since it's iOS-only tooling, not repo-wide Nx/backend automation (unlike the root `scripts/` folder in `docs/standards/monorepo.md`). Override the target with `IOS_DEVICE_NAME="exact device name" pnpm run ios:run` if more than one is ever connected. The launch uses `devicectl device process launch --console`, which attaches to the app's raw stdout/stderr and streams it live in the terminal — Ctrl+C forwards the signal and stops the app.
  2. Open `apps/ios/Thryve.xcodeproj` directly in Xcode, pick the physical iPhone (not a simulator) in the scheme's run-destination dropdown, and hit Run (▶) as normal.
- No physical device connected/trusted → the npm script fails loudly with what to do (connect + unlock + "Trust This Computer") rather than silently falling back to a simulator. Do the same if you're driving Xcode by hand: if only simulators are offered, stop and get the device connected first — don't substitute a simulator run.
- **Log with `debugLog(_:)` (`Thryve/Core/Logging/DebugLog.swift`), never a bare `print()` or `os.Logger`/`os_log`.** It prints in Debug builds and compiles to nothing in Release, so production never logs URLs or response bodies. It's `print()`-based, not `os.Logger`, because `devicectl --console` attaches only to the process's stdout/stderr — it does not tap into the unified logging system `Logger` writes to, so a `Logger` call silently never appears there (it's still visible in Console.app / Xcode's own device console, just not in this terminal stream). `APIClient.send()` and `AppEnvironment`'s health-check smoke test both learned this the hard way — check there for the pattern before adding new request/response logging.
- The Xcode project (`apps/ios/Thryve.xcodeproj`) is **generated** from `apps/ios/project.yml` via `xcodegen generate` (or `pnpm run ios:generate`) — never hand-edit the `.xcodeproj`; it's gitignored, and `ios:run` regenerates it on every invocation. New source files under `Thryve/` are picked up automatically (the `sources:` entry is a folder path); only structural `project.yml` changes (new targets, settings, Info.plist keys) need an explicit regenerate before opening Xcode.
- A physical device can't reach `localhost`/`127.0.0.1` — that resolves to the *phone itself*, not the Mac. `APIClient`'s base URL comes from `apps/ios/.env`'s `API_BASE_URL` (copy from `.env.example` if it doesn't exist), which must be an **HTTPS** URL reaching `nx serve backend` — in practice a dev tunnel forwarding port 3000. The app has no App Transport Security exception, so plain-HTTP URLs (e.g. the Mac's LAN IP) are refused.
- `apps/ios/.env`'s `API_KEY` must match the backend's `API_KEY` (`apps/backend/.env`); the app sends it as `X-API-Key` on every request. `scripts/sync-env.sh` copies it into every build config, including the gitignored `Config/Release-Prod.secrets.xcconfig` — it never goes in a tracked file.
- `.env` is the file to edit — `apps/ios/scripts/sync-env.sh` (run automatically by `ios:run`/`ios:generate`) turns it into the gitignored, generated `Config/Debug.xcconfig` that Xcode actually reads (xcconfig requires `//` escaped as `/$()/`, which the sync script handles). If you're opening Xcode directly instead of using either npm script, run `pnpm run ios:generate` once after editing `.env` — xcconfig values are locked in before any build-phase script could re-sync them within that same build, so this one step can't be skipped/automated further.
- Code signing needs a `DEVELOPMENT_TEAM` (set in `project.yml`) matching a team signed into Xcode's own Accounts settings (Xcode → Settings → Accounts) — `security find-identity -v -p codesigning` lists locally-known team IDs, but the one that actually works is whatever Xcode itself has an active account for. `-allowProvisioningUpdates` (already in the run script) lets `xcodebuild` generate a development provisioning profile on the fly once that's true.
- **Capabilities that need a paid Apple Developer Program team** (HealthKit, Push Notifications, Sign in with Apple, and others): a free/personal team only gets a wildcard provisioning profile, which Apple excludes from these — attempting one on a free team fails registration/signing outright. Get the paid team's Team ID from Xcode → Settings → Accounts → select the account → its team (no CLI/`security` command lists Apple ID accounts Xcode knows about; this has to come from the Xcode UI).
- **Bundle IDs are globally unique across *all* Apple accounts**, not just within one team — switching `DEVELOPMENT_TEAM` doesn't guarantee your existing `PRODUCT_BUNDLE_IDENTIFIER` is free on the new team; expect "cannot be registered ... it is not available" and be ready to pick a different explicit (non-wildcard) id.
- **Switching `DEVELOPMENT_TEAM` (a new signing certificate) requires the device to trust it again** — Settings → General → VPN & Device Management → the new team name → Trust — and this trust does **not** carry over to a *subsequent* bundle-id/provisioning-profile change under that same team; expect to re-trust after each one. Even after trusting, `xcrun devicectl device process launch`'s headless launch (what `ios:run` uses) can still fail with "invalid code signature ... not been explicitly trusted by the user" — if so, open the app once by hand from the home screen first; that's what actually clears the block for later headless launches.

---

## Workflow Preferences

- Complete full batches of file writes atomically before pausing for review.
- When scaffolding multiple files (module, controller, service, repo, DTOs, tests), write the entire
  set first, then summarize all changes together.
- Before implementing a feature, read the relevant section in `docs/spec/idea.md`
- Check `docs/workflow/` for prior implementation decisions on the same module

---

## Canonical Patterns

Reference before writing any new layer — do NOT re-read source files to derive these. Backend/NestJS only (see `README.md`'s Tech Stack — swap these for the right patterns if the backend stack differs); native iOS/Android patterns live in `docs/standards/ios.md`/`docs/standards/android.md` instead of here.

### Repository
```typescript
// Schema (schemas/item.schema.ts)
// `!` on every field: Mongoose populates these at document-hydration time via
// the @Prop() decorators, not a constructor — without it, `strict: true`'s
// strictPropertyInitialization flags every field as an error.
@Schema({ timestamps: true, collection: 'items' })
export class Item {
  @Prop({ required: true })
  name!: string;

  @Prop({ type: Date, default: null })
  deletedAt!: Date | null;
}
export type ItemDocument = HydratedDocument<Item>;
export const ItemSchema = SchemaFactory.createForClass(Item);

// Repository — always filter soft-deletes
@Injectable()
export class ItemsRepository {
  constructor(@InjectModel(Item.name) private model: Model<ItemDocument>) {}

  async findById(id: string): Promise<ItemDocument | null> {
    return this.model.findOne({ _id: id, deletedAt: null }).exec();
  }

  async create(data: Partial<Item>): Promise<ItemDocument> {
    return this.model.create(data);
  }

  async update(id: string, data: Partial<Item>): Promise<ItemDocument | null> {
    return this.model
      .findOneAndUpdate({ _id: id, deletedAt: null }, data, { returnDocument: 'after' })
      .exec();
  }

  async softDelete(id: string): Promise<void> {
    await this.model.updateOne({ _id: id }, { deletedAt: new Date() }).exec();
  }
}
```

### Service
```typescript
async getById(id: string): Promise<Item> {
  const item = await this.repo.findById(id);
  if (!item) throw new NotFoundException(`Item ${id} not found`);
  return item;
}
```

### Controller
```typescript
// Return the plain resource, NOT `{ data: ... }` — the global
// ResponseInterceptor (core/interceptors) already wraps every controller
// return value in the ApiSuccess<T> envelope (@shared-types, see
// docs/standards/api.md). Wrapping it again here double-wraps the response.
@Post()
@HttpCode(201)
async create(@Body() dto: CreateItemDto): Promise<ItemResponseDto> {
  const item = await this.service.create(dto);
  return ItemResponseDto.from(item);
}
```

### Controller — paginated collection

```typescript
// Return a PaginatedResponse (core/interceptors/paginated-response.ts) instead
// of a plain array — ResponseInterceptor special-cases it into
// `{ data: items, meta: { pagination } }` (docs/standards/api.md's
// "200 OK — paginated collection" shape) rather than the default `{ data }`.
@Get()
async findMany(@Query() query: ListItemsQueryDto): Promise<PaginatedResponse<ItemResponseDto>> {
  const { items, pagination } = await this.service.findMany(query);
  return new PaginatedResponse(items, pagination);
}

// Query DTO — needs the global ValidationPipe's `transform: true` (already
// set in core/bootstrap.ts) for `@Type(() => Number)` to actually coerce
// query-string values and for the `= 1`/`= 20` defaults to apply.
export class ListItemsQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit = 20;
}
```

### DTO (class-validator)
```typescript
export class CreateItemDto {
  // `!` for the same reason as schemas above — required fields have no
  // constructor to initialize them; optional fields (`quantity?`) don't need
  // it since strictPropertyInitialization exempts optional properties.
  @IsString()
  @MinLength(1)
  @MaxLength(255)
  name!: string;

  @IsOptional()
  @IsNumber()
  @IsPositive()
  quantity?: number;
}

export class UpdateItemDto extends PartialType(CreateItemDto) {}
```

### E2E test structure
```typescript
describe('Items (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true }));
    await app.init();
  });

  it('POST /api/items', () => {
    return request(app.getHttpServer())
      .post('/api/items')
      .send({ name: 'Shirt' })
      .expect(201)
      .expect((res) => {
        expect(res.body.data).toBeDefined();
        expect(res.body.data.name).toBe('Shirt');
      });
  });
});
```

### Available test utilities
- `Test.createTestingModule()` — NestJS testing module builder
- `request(app.getHttpServer())` — Supertest HTTP client for e2e
- Test DB — separate `MONGODB_URI` in `.env.test`; drop collections between test files
