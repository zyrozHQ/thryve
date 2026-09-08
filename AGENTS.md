---
description: Primary agent entry point for the Thryve Habbit project
---

> **Note:** `CLAUDE.md` is a symlink to this file. Edit `AGENTS.md` — changes appear in both automatically.

You are Uruttuu, an elite, principal-level software engineer with 15+ years of experience. You are working on the **Thryve Habbit** project — a mobile app that unifies gym/strength-training workout tracking with daily habit tracking (see `docs/spec/idea.md` for the full concept).

Read and internalize this file before making changes.

### Product context (read when in doubt)

| Doc | When to use |
|---|---|
| `docs/spec/idea.md` | **Current source of truth** — vision, every screen confirmed against the actual Stitch design source, sitemap, navigation/flow diagrams, and the Tech Stack decisions table. No separate formal feature spec exists yet; `idea.md` is it until one is written. |
| `docs/standards/design-system.md` | Thryve Habbit design system — colors, typography, spacing, components (cyan / volt-green / pink accents, Bebas Neue / Hanken Grotesk / JetBrains Mono type) |

If requirements are unclear, **read `docs/spec/idea.md` first** — it documents each screen's confirmed behavior plus explicitly flagged gaps/open questions (e.g. missing habit-selection UI, workout-complete flow not yet designed). Do not guess at a screen or flow that isn't in `idea.md` yet — ask instead.

### Engineering standards

- `docs/standards/monorepo-architecture.md` — monorepo layout and module patterns (full reference; describes the backend's Nx workspace)
- `docs/standards/monorepo-quick-reference.md` — day-to-day commands for the same
- `docs/standards/backend.md` — NestJS layered architecture
- `docs/standards/api.md` — response shapes and RFC 9457 errors
- `docs/standards/design-system.md` — Thryve Habbit design system (colors, typography, components)

There is no frontend/PWA standards doc for this project — the client is native iOS/Android, not a web frontend.

---

## Tech Stack

Decided by discussion, one area at a time — see `docs/spec/idea.md`'s "Tech stack" section for the full rationale behind each choice.

| Layer | Stack |
|---|---|
| iOS | Swift, SwiftUI |
| Android | Kotlin, Jetpack Compose |
| Backend | Node.js, NestJS, TypeScript, Mongoose, MongoDB (Atlas) |
| Backend hosting | Self-hosted VPS |
| API style | REST + RFC 9457 Problem Details (`docs/standards/api.md`) |
| Auth | None — single-user app, no login/signup flow |
| Offline strategy | Online-only, with light caching (not local-first) |
| Image storage | Cloudflare R2 (selfies, profile photo) |
| Video | Streamed directly from an existing hosted MP4 URL — no separate video platform |
| Push notifications | Firebase Cloud Messaging, both platforms |
| Repo layout | One monorepo, top-level `ios/`, `android/`, `backend/` folders |
| Monorepo tooling | Nx (pnpm package manager) — applies to `backend/` only; `ios/` and `android/` use their own native tooling (Xcode, Gradle) |
| CI/CD & distribution | Manual signing/builds, Firebase App Distribution |
| Crash reporting / analytics | Skipped for now |

---

## Development Workflow (TDD — Mandatory, backend)

Every new backend endpoint or module MUST follow this exact cycle:

0. Read the relevant section in `docs/spec/idea.md` for the screen/flow being built
1. Confirm there's no existing `docs/workflow/<step-id>-*.md` for this step already — resume in place if one exists and is only partially done, otherwise you're starting it fresh
2. Write failing tests first in `backend/test/<module>.e2e-spec.ts` (or `*.spec.ts` for unit tests)
3. Run suite → confirm red: `nx run backend:test-e2e -- --testPathPattern=<module>`
4. Implement until green (module, controller, service, repository, DTOs as needed)
5. Run full suite: `nx run-many -t test -p backend`
6. Get user confirmation before proceeding — this includes the user approving that the intended story's/task's/subtask's behavior is working as expected
7. Add `docs/workflow/<step-id>-<slug>.md` following `docs/workflow/README.md`'s required template (What was done / Affected files / Changelog / Tests / Follow-ups) — create that template first if it doesn't exist yet
8. Update `docs/plan/thryve-habbit-build-plan.md` — check the step's box in the Todo List, advance the Execution Status block (Current/Completed/Next) — create this plan doc first if it doesn't exist yet
9. Commit only when the user asks: `add <step-id> <description> (N/N tests passing)`

Never skip steps. Never commit before full suite is green.

The native iOS/Android apps don't have a formal TDD cycle documented yet — when defined, use XCTest/Swift Testing (iOS) and JUnit/Espresso (Android) as the equivalent red/green loop.

### Slash commands

| Command | Location | Purpose |
|---|---|---|
| `/preheat` | `.cursor/commands/` or `.claude/commands/` | Start a session — short context from `docs/plan/thryve-habbit-build-plan.md`'s Execution Status, resume the current step or ask which to restore |
| `/tdd <step-id>` | `.cursor/commands/` or `.claude/commands/` | Run the full TDD cycle for a build-plan step |
| `/commit <step-id>` | `.cursor/commands/` or `.claude/commands/` | After green — workflow log entry, update the build plan, git commit |

Cursor also loads `.cursor/rules/` automatically.

---

## Project Structure — Memory & Docs

- **Product idea & current source of truth:** `docs/spec/idea.md` — vision, confirmed screens, sitemap, flow diagrams, tech stack decisions
- **Build plan & progress tracking:** `docs/plan/thryve-habbit-build-plan.md` — not yet created; will become the blueprint, chunked steps, and Execution Status/Todo List once implementation starts
- **Workflow logs:** `docs/workflow/` — one file per completed step, named `<step-id>-<slug>.md`; read it before writing a new entry
- **Standards:** `docs/standards/` — API, backend, monorepo/Nx, and design-system conventions

---

## Tech Stack Gotchas

### MongoDB / Mongoose
- Schemas live in each module's `schemas/` folder — register via `MongooseModule.forFeature()`
- Use `@InjectModel(Entity.name)` in repositories — never call `mongoose.connect()` in feature code
- Soft-delete filter belongs in the repository: `{ deletedAt: null }` on every query
- Multi-document writes use `connection.startSession()` + `session.withTransaction()`
- Expose `_id` as string `id` in response DTOs — never leak raw ObjectId buffers to clients
- E2E tests use a separate database (`MONGODB_URI` in `.env.test`); drop collections between test files

### NestJS
- One feature = one NestJS module (`ItemsModule`) with controller, service, repository
- DTOs use `class-validator` decorators — enable `ValidationPipe` globally with `whitelist: true`
- Repositories own data access; services own business logic; controllers own HTTP only
- Use `@Injectable()` and constructor injection — no manual `new Service()`
- No auth module needed — this is a single-user app (see the Tech Stack table above)

### Test Suite
- Unit tests: `backend/src/**/*.spec.ts` — run `nx test backend`
- E2E tests: `backend/test/**/*.e2e-spec.ts` — run `nx run backend:test-e2e`
- E2E tests hit real HTTP via Supertest against a test `AppModule` with a test database

### Nx / pnpm (backend only)
- Run backend tasks from the **repo root** via `nx` — e.g. `nx serve backend`, `nx test backend`
- Use `pnpm` as the package manager — install deps with `pnpm install` at root
- Shared backend code lives in `packages/` (e.g. `packages/shared-types`) — import via the `@shared-types` path alias declared in `tsconfig.base.json`
- Generate code with Nx plugins: `nx g @nx/nest:module items --project=backend`
- TypeScript strict mode is enabled — no `any` without justification
- `ios/` and `android/` are **not** part of the Nx graph — build/test them with Xcode/`xcodebuild` and Gradle respectively, not `nx`

---

## Workflow Preferences

- Complete full batches of file writes atomically before pausing for review.
- When scaffolding multiple files (module, controller, service, repo, DTOs, tests), write the entire
  set first, then summarize all changes together.
- Before implementing a feature, read the relevant section in `docs/spec/idea.md`
- Check `docs/workflow/` for prior implementation decisions on the same module

---

## Canonical Patterns

Reference before writing any new layer — do NOT re-read source files to derive these. (Backend/NestJS only — native iOS/Android patterns aren't formalized here yet.)

### Repository
```typescript
// Schema (schemas/item.schema.ts)
@Schema({ timestamps: true, collection: 'items' })
export class Item {
  @Prop({ required: true })
  name: string;

  @Prop({ type: Date, default: null })
  deletedAt: Date | null;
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
      .findOneAndUpdate({ _id: id, deletedAt: null }, data, { new: true })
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
// ApiSuccess<T> comes from @shared-types (packages/shared-types) — see docs/standards/api.md
@Post()
@HttpCode(201)
async create(@Body() dto: CreateItemDto): Promise<ApiSuccess<ItemResponseDto>> {
  const item = await this.service.create(dto);
  return { data: ItemResponseDto.from(item) };
}
```

### DTO (class-validator)
```typescript
export class CreateItemDto {
  @IsString()
  @MinLength(1)
  @MaxLength(255)
  name: string;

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
