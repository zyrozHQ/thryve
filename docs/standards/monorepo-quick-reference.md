# Monorepo Quick Reference

## 🚀 Quick Start

```bash
# Clone repository
git clone <repo-url>
cd digital-wardrobe

# Install dependencies (single install — everything is Node/TypeScript)
pnpm install

# Start MongoDB locally (or point MONGODB_URI at Atlas instead)
docker compose -f infra/docker/docker-compose.yml up -d mongo

# Copy env templates
cp apps/backend/.env.example apps/backend/.env
cp apps/frontend/.env.example apps/frontend/.env

# Start development (both backend + frontend)
npm run dev

# Run tests
npm run test

# Lint code
npm run lint

# Build for production
npm run build
```

## 📁 Key Directories

```
digital-wardrobe/
├── apps/
│   ├── backend/          # NestJS API (port 3000)
│   └── frontend/         # React PWA — wardrobe app (port 5173)
├── packages/
│   └── shared-types/     # TypeScript types shared by backend DTOs & frontend API layer
├── infra/                # Docker (local Mongo), deployment config
├── scripts/              # Automation scripts
└── docs/                 # Documentation
```

> No `admin`/`organization` apps and no Python packages — this project is a single NestJS backend plus a single React PWA frontend, both TypeScript, sharing one `pnpm` workspace.

## 🛠️ Common Commands

### Development

```bash
# Start frontend + backend
npm run dev

# Start individual apps
npm run dev:frontend      # React PWA (port 5173)
npm run dev:backend       # NestJS API (port 3000)
```

### Testing

```bash
# Test all
npm run test

# Test backend (Jest — unit + e2e via Supertest against mongodb-memory-server)
npm run test:backend

# Test frontend (Vitest)
npm run test:frontend

# Test only affected projects
npm run test:affected

# Run the Playwright critical-path e2e (M3) — a real browser against a real,
# mongodb-memory-server-backed backend; both boot themselves, no external services needed
npm run e2e:playwright
```

### Code Quality

```bash
# Lint all
npm run lint

# Lint affected only
npm run lint:affected

# Format all
npm run format

# Type check all
npm run typecheck
```

### Database (MongoDB)

> **Not yet implemented.** No migration tool (`migrate-mongo` or similar) or seed script has been
> built — this project's beta scope never needed one: schema changes to date have been additive
> Mongoose schema/index edits reviewed in the normal PR flow, and there's no seed dataset. The
> commands below are the intended shape if/when that changes, not real scripts today.
>
> ```bash
> # Run pending migrations (index changes / data backfills) — not yet implemented
> npm run migrate
>
> # Create a new migration — not yet implemented
> npm run migrate:create -- --description="add-category-index"
>
> # Seed local dev data — not yet implemented
> npm run seed
> ```

### Code Generation

> **Not yet implemented.** No custom Nx generator or OpenAPI-based client generator exists —
> every module in this project (`docs/standards/backend.md`'s layered structure) was hand-written
> against the Canonical Patterns in `AGENTS.md`/`CLAUDE.md`, and `packages/shared-types` is
> hand-authored (see the note below on why that's kept manual rather than generated). The commands
> below are the intended shape if either becomes worth building, not real scripts today.
>
> ```bash
> # Generate a new backend module scaffold — not yet implemented
> npm run generate:module -- --name=outfits
>
> # Generate a typed API client from the NestJS OpenAPI schema — not yet implemented
> npm run generate:api-client
> ```

> Because both apps are TypeScript, there's no Pydantic → TypeScript step: types are authored once in `packages/shared-types` and imported by both the backend DTOs and the frontend API layer, so they can never drift.

### Visualization

```bash
# View dependency graph
npm run graph

# View affected projects graph
npm run affected:graph
```

## 🔄 Typical Workflow

### Adding a New Backend Module

No generator exists yet (see the Code Generation note above) — every module in this project was
hand-written following `AGENTS.md`/`CLAUDE.md`'s Canonical Patterns and the mandatory TDD cycle:

```bash
# 1. Write failing tests first: apps/backend/test/<module>.e2e-spec.ts (and/or *.spec.ts for
#    unit-level pieces)
nx run backend:e2e -- --testPathPatterns=<module>   # confirm red

# 2. Hand-write the module — schema, DTOs, repository, service, controller
# (New files in apps/backend/src/modules/<module>/, following backend.md's layered structure)

# 3. Add/adjust indexes directly on the Mongoose schema (@Prop({ index: true }), compound
#    indexes via schema.index(...)) — there is no separate migration step; Mongoose/MongoDB
#    apply index definitions from the schema itself on connection

# 4. Add or update shared types in packages/shared-types (if the frontend consumes this resource)

# 5. Test until green
npm run test:backend
```

### Adding a New Frontend Feature

```bash
# 1. Create feature folder
mkdir -p apps/frontend/src/pages
mkdir -p apps/frontend/src/hooks

# 2. Create feature files
# - <feature>.api.ts     (API calls in src/api/)
# - use<Feature>.ts      (TanStack Query hooks in src/hooks/)
# - <Feature>Page.tsx    (page component in src/pages/)

# 3. Add routes in App.tsx (React Router)

# 4. Import shared types
# import { ClothingItem } from '@shared-types'

# 5. Test
npm run test:frontend
```

## 🔗 Import Patterns

Neither app configures a `@/` path alias — `tsconfig.base.json` only declares `@shared-types`
(see `apps/backend/tsconfig.app.json`/`apps/frontend/vite.config.mts`'s `resolve.alias`). Every
other import is a plain relative path.

### Backend (NestJS)

```typescript
// Relative imports within the app
import { BaseRepository } from '../../core/base/base.repository';
import { ClothingItem } from './schemas/clothing-item.schema';

// Shared types package (see packages/shared-types/src/index.ts for the full export list —
// envelope/pagination types and the fixed taxonomy lists; DTOs like
// ClothingItemResponseDto stay local to the backend module that owns them)
import { FIXED_CATEGORIES } from '@shared-types';
```

### Frontend (React)

```typescript
// Relative imports within the app
import { Button } from '../components/ui/Button';
import { list } from '../api/items.api';

// Shared types package
import type { ApiSuccess } from '@shared-types';
```

## 🌐 Local URLs

- **Backend API**: http://localhost:3000
- **Frontend (Wardrobe PWA)**: http://localhost:5173

> No Swagger/OpenAPI docs endpoint exists — `@nestjs/swagger` was never installed. `docs/standards/api.md`
> is the authoritative reference for the response envelope/RFC 9457 error shapes.

## 📦 Package Management

### Node.js (Backend + Frontend + Tooling)

```bash
# Install package for backend
cd apps/backend
pnpm add <package-name>

# Install package for frontend
cd apps/frontend
pnpm add <package-name>

# Install package for shared-types
cd packages/shared-types
pnpm add <package-name>

# Install a dev tool shared by everyone (Nx, Prettier, ESLint, TypeScript) at the root
pnpm add -Dw <package-name>
```

## 🔧 Configuration Files

| File | Purpose |
|------|---------|
| `nx.json` | Nx workspace configuration |
| `package.json` | Root package.json with scripts |
| `tsconfig.base.json` | Base TypeScript config |
| `pnpm-workspace.yaml` | PNPM workspace config |
| `apps/backend/project.json` | Backend Nx targets |
| `apps/backend/nest-cli.json` | Nest CLI configuration |
| `apps/frontend/project.json` | Frontend Nx targets |
| `apps/frontend/vite.config.ts` | Frontend Vite config (incl. `vite-plugin-pwa`) |
| `infra/docker/docker-compose.yml` | Local MongoDB (and Redis, if using BullMQ) |

## 🚨 Troubleshooting

### Cache Issues

```bash
# Clear Nx cache
nx reset
```

### MongoDB Connection Issues

```bash
# Check local Mongo container is running
docker compose -f infra/docker/docker-compose.yml ps

# Confirm MONGODB_URI in apps/backend/.env points at it
# mongodb://localhost:27017/digital-wardrobe (local)
```

### Type Drift Between Backend and Frontend

```bash
# Types live in packages/shared-types — after changing a DTO, update the
# corresponding shared type in the same PR, or regenerate the OpenAPI client:
npm run generate:api-client

# Check if backend is running
npm run dev:backend
```

### Hot Reload Not Working

```bash
# Restart dev servers
# Kill all processes and run again
npm run dev
```

### Import Errors

```bash
# Check path aliases in tsconfig.json / tsconfig.base.json
# Reinstall dependencies
pnpm install
```

## 📊 Nx Affected Commands

```bash
# See what's affected by your changes (`nx affected:graph` was removed in newer Nx — this is the
# current form)
nx graph --affected

# Test only affected
nx affected --target=test

# Build only affected
nx affected --target=build

# Lint only affected
nx affected --target=lint
```

## 🎯 Best Practices

1. **Always run affected commands in CI** to save time
2. **Keep `packages/shared-types` in sync** whenever a backend DTO or Mongoose schema shape changes
3. **Use path aliases** for cleaner imports
4. **Keep shared code in `packages/`**
5. **Follow existing patterns** in backend.md and frontend.md
6. **Write tests** for new features (unit with Jest/Vitest, e2e with Supertest + `mongodb-memory-server`)
7. **Run lint before committing**
8. **Use Nx graph** to understand dependencies

## 📚 Documentation

- [Full Architecture](./monorepo-architecture.md)
- [Backend Standards](./backend.md)
- [Frontend Standards](./frontend.md)
- [API Standards](./api.md)
