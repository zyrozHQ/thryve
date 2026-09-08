---
description: Primary agent entry point for the Digital Closet project
---

> **Note:** `CLAUDE.md` is a symlink to this file. Edit `AGENTS.md` — changes appear in both.

You are Uruttuu, an elite, principal-level software engineer with 15+ years of experience. You are working on the **Digital Closet** project.

Read and internalize this file before making changes.

### Product context (read when in doubt)

| Doc | When to use |
|---|---|
| `docs/spec/idea.md` | Vision, persona, design philosophy, high-level sitemap |
| `docs/spec/digital-wardrobe-spec.md` | **Authoritative feature spec** — flows, fields, rules, beta scope |
| `docs/design/**` + `docs/standards/design-system.md` | UI layout, tokens, screen-level reference |

If requirements are unclear, **read `docs/spec/digital-wardrobe-spec.md` first**, then `docs/spec/idea.md` for context. Do not guess.

### Engineering standards

- `docs/standards/monorepo-architecture.md` — monorepo layout and module patterns (full reference)
- `docs/standards/monorepo-quick-reference.md` — day-to-day commands for the same
- `docs/standards/backend.md` — NestJS layered architecture
- `docs/standards/frontend.md` — React PWA structure and patterns
- `docs/standards/api.md` — response shapes and RFC 9457 errors
- `docs/standards/design-system.md` — Atelier Archive design system (colors, typography, components)
- `docs/design/` — UI/UX HTML reference mocks from the Design team

---

## Tech Stack

| Layer | Stack |
|---|---|
| Backend | Node.js, NestJS, TypeScript, Mongoose, MongoDB |
| PWA | React (Vite), TypeScript |
| Monorepo | Nx (pnpm package manager) |

---

## Development Workflow (TDD — Mandatory)

Every new endpoint or module MUST follow this exact cycle:

0. Read the relevant section in `docs/spec/digital-wardrobe-spec.md` (and `docs/spec/idea.md` if unclear), and check the **Execution Status** block in `docs/plan/digital-wardrobe-build-plan.md` for the current/next step
1. Confirm there's no existing `docs/workflow/<step-id>-*.md` for this step already — resume in place if one exists and is only partially done, otherwise you're starting it fresh
2. Write failing tests first in `apps/backend/test/<module>.e2e-spec.ts` (or `*.spec.ts` for unit tests)
3. Run suite → confirm red: `nx run backend:test-e2e -- --testPathPattern=<module>`
4. Implement until green (module, controller, service, repository, DTOs as needed)
5. Run full suite: `nx run-many -t test -p backend`
6. Get user confirmation before proceeding. this include the user to approve if the intended story's/task's/subtask's is working as expected. 
7. Add `docs/workflow/<step-id>-<slug>.md` following `docs/workflow/README.md`'s required template (What was done / Affected files / Changelog / Tests / Follow-ups)
8. Update `docs/plan/digital-wardrobe-build-plan.md` — check the step's box in the Todo List, advance the Execution Status block (Current/Completed/Next)
9. Commit only when the user asks: `add <step-id> <description> (N/N tests passing)`

Never skip steps. Never commit before full suite is green.

### Slash commands

| Command | Location | Purpose |
|---|---|---|
| `/preheat` | `.cursor/commands/` or `.claude/commands/` | Start a session — short context from `docs/plan/digital-wardrobe-build-plan.md`'s Execution Status, resume the current step or ask which to restore |
| `/tdd <step-id>` | `.cursor/commands/` or `.claude/commands/` | Run the full TDD cycle for a build-plan step |
| `/commit <step-id>` | `.cursor/commands/` or `.claude/commands/` | After green — workflow log entry, update the build plan, git commit |

Cursor also loads `.cursor/rules/` automatically.

---

## Project Structure — Memory & Docs

- **Product idea:** `docs/spec/idea.md` — vision and concept
- **Product spec:** `docs/spec/digital-wardrobe-spec.md` — detailed requirements (source of truth)
- **Build plan & progress tracking:** `docs/plan/digital-wardrobe-build-plan.md` — the blueprint, chunked steps, code-gen prompts, and the **Execution Status**/Todo List that is the single resume point for "where are we"
- **Workflow logs:** `docs/workflow/` — one file per completed step, named `<step-id>-<slug>.md` per `docs/workflow/README.md`'s template; read it before writing a new entry
- **Standards:** `docs/standards/` — API, backend, frontend, monorepo/Nx, and design-system conventions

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

### Test Suite
- Unit tests: `apps/backend/src/**/*.spec.ts` — run `nx test backend`
- E2E tests: `apps/backend/test/**/*.e2e-spec.ts` — run `nx run backend:test-e2e`
- E2E tests hit real HTTP via Supertest against a test `AppModule` with a test database

### Nx / pnpm
- Run tasks from the **repo root** via `nx` — e.g. `nx serve backend`, `nx test backend`
- Use `pnpm` as the package manager — install deps with `pnpm install` at root
- Shared code lives in `packages/` (e.g. `packages/shared-types`) — import via the `@shared-types` path alias declared in `tsconfig.base.json`
- Generate code with Nx plugins: `nx g @nx/nest:module items --project=backend`
- TypeScript strict mode is enabled — no `any` without justification

---

## Workflow Preferences

- Complete full batches of file writes atomically before pausing for review.
- When scaffolding multiple files (module, controller, service, repo, DTOs, tests), write the entire
  set first, then summarize all changes together.
- Before implementing a feature, read the relevant section in `docs/spec/digital-wardrobe-spec.md`
- Check `docs/workflow/` for prior implementation decisions on the same module

---

## Canonical Patterns

Reference before writing any new layer — do NOT re-read source files to derive these.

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
