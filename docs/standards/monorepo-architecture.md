# Monorepo Architecture Blueprint

## Executive Summary

This document provides a complete monorepo architecture design for the **Digital Wardrobe PWA** project, integrating a **NestJS + MongoDB backend** and a **React + TypeScript (Vite PWA) frontend** into a unified, scalable repository structure. Because both apps are TypeScript, this monorepo is simpler than a polyglot one: there is no second language runtime to manage, and API types can be shared directly instead of generated across languages. The design follows modern monorepo best practices while adhering to the established backend and frontend architecture standards ([backend.md](./backend.md), [frontend.md](./frontend.md)).

---

## 1. Monorepo Tooling Recommendation

### Selected Tool: **Nx**

After evaluating multiple monorepo tools, **Nx** is the recommended choice for this project.

#### Comparison Matrix

| Feature | Nx | Turborepo | pnpm Workspaces (alone) | Lerna |
|---------|----|-----------| -------------------------|-------|
| TypeScript Support | ✅ Excellent | ✅ Excellent | ✅ Native | ✅ Good |
| Caching | ✅ Local + Remote | ✅ Local + Remote | ❌ None | ❌ None |
| Task Pipelines | ✅ Advanced | ✅ Good | ⚠️ Manual (npm scripts) | ⚠️ Basic |
| Dependency Graph | ✅ Visual + CLI | ✅ Basic | ❌ None | ❌ None |
| Code Generators | ✅ Built-in (`nx g`) | ❌ None | ❌ None | ❌ None |
| NestJS Plugin | ✅ Official (`@nx/nest`) | ⚠️ Manual config | ⚠️ Manual config | ⚠️ Manual config |
| React/Vite Plugin | ✅ Official (`@nx/vite`, `@nx/react`) | ⚠️ Manual config | ⚠️ Manual config | ⚠️ Manual config |
| Learning Curve | ⚠️ Moderate | ✅ Easy | ✅ Easy | ✅ Easy |

#### Why Nx?

1. **First-Class NestJS + React Support**: Official generators/executors for both (`@nx/nest`, `@nx/react`, `@nx/vite`)
2. **Intelligent Caching**: Local (and optionally remote) computation caching speeds up builds and tests
3. **Affected Commands**: Only run tasks on projects affected by changes (critical for CI/CD, even with just two apps)
4. **Dependency Graph Visualization**: Built-in tools to understand how `apps/frontend` and `apps/backend` relate through `packages/shared-types`
5. **Task Orchestration**: Parallel execution with dependency management (e.g. build `shared-types` before `frontend`)
6. **Developer Experience**: Excellent CLI, VS Code integration, and documentation

#### Alternative Considered

- **Plain pnpm workspaces**: Sufficient for a project this size (two apps, one shared package) if you want to avoid Nx's config surface entirely — `pnpm -r run build`, etc. Trade-off: no caching, no affected-only runs, no dependency graph. Worth revisiting if the workspace never grows past its current two apps.
- **Turborepo**: A reasonable alternative to Nx for a pure TS/JS monorepo — simpler config, similar caching model — but lacks Nx's NestJS/React generators and the richer dependency-graph tooling used in `nx-guide.md`.

---

## 2. Final Folder Structure

```
digital-wardrobe/                       # Root monorepo
├── .github/
│   ├── workflows/
│   │   ├── ci.yml                      # Main CI pipeline
│   │   ├── deploy-backend.yml          # Backend deployment
│   │   ├── deploy-frontend.yml         # Frontend deployment
│   │   └── pr-checks.yml               # PR validation
│   └── CODEOWNERS                      # Code ownership rules
│
├── apps/
│   ├── backend/                        # NestJS API application
│   │   ├── .env.example
│   │   ├── nest-cli.json
│   │   ├── package.json                # Backend-specific dependencies
│   │   ├── tsconfig.json
│   │   ├── tsconfig.build.json
│   │   ├── jest.config.js
│   │   ├── README.md
│   │   ├── src/
│   │   │   ├── main.ts
│   │   │   ├── app.module.ts
│   │   │   ├── core/
│   │   │   │   ├── base/
│   │   │   │   │   ├── base.repository.ts
│   │   │   │   │   └── base.service.ts
│   │   │   │   ├── config/
│   │   │   │   ├── database/
│   │   │   │   ├── exceptions/
│   │   │   │   ├── interceptors/
│   │   │   │   ├── middleware/
│   │   │   │   ├── guards/
│   │   │   │   ├── decorators/
│   │   │   │   └── logger/
│   │   │   ├── modules/
│   │   │   │   ├── auth/
│   │   │   │   │   ├── auth.module.ts
│   │   │   │   │   ├── auth.controller.ts
│   │   │   │   │   ├── auth.service.ts
│   │   │   │   │   ├── strategies/
│   │   │   │   │   ├── guards/            # jwt-auth.guard.ts, profile-ownership.guard.ts
│   │   │   │   │   └── dto/
│   │   │   │   ├── users/
│   │   │   │   ├── profiles/
│   │   │   │   ├── clothing-items/
│   │   │   │   ├── outfits/
│   │   │   │   ├── search/
│   │   │   │   └── uploads/               # Cloudflare R2 presigned URLs
│   │   │   └── scripts/
│   │   │       ├── generate-module.ts
│   │   │       └── seed.ts
│   │   ├── migrations/                 # migrate-mongo migration files
│   │   └── test/
│   │       ├── jest-e2e.json
│   │       ├── app.e2e-spec.ts
│   │       └── modules/
│   │
│   └── frontend/                       # React PWA (wardrobe app)
│       ├── .env.example
│       ├── index.html
│       ├── package.json
│       ├── tsconfig.json
│       ├── vite.config.ts              # incl. vite-plugin-pwa
│       ├── tailwind.config.js
│       ├── postcss.config.js
│       ├── README.md
│       ├── public/
│       │   └── icons/                  # PWA manifest icons
│       └── src/
│           ├── App.tsx
│           ├── main.tsx
│           ├── api/                    # axios client + per-resource API modules
│           ├── store/                  # Zustand stores (activeProfileId, auth)
│           ├── pages/                  # Login, ProfileSelection, Home, ItemForm, OutfitBuilder, Search
│           ├── components/             # ItemCard, OutfitCard, ImageUploader, TopNav, ui/
│           ├── hooks/                  # TanStack Query hooks (useItems, useOutfits, useProfiles)
│           ├── pwa/                    # registerSW.ts
│           └── types/                  # local-only types (mirrors packages/shared-types)
│
├── packages/                           # Shared libraries
│   ├── shared-types/                   # Shared TypeScript types (hand-written, TS-to-TS — no generation step)
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   └── src/
│   │       ├── index.ts
│   │       ├── auth.types.ts
│   │       ├── profile.types.ts
│   │       ├── clothing-item.types.ts
│   │       ├── outfit.types.ts
│   │       └── common/
│   │           ├── pagination.types.ts
│   │           └── response.types.ts
│   │
│   └── ui-components/                  # Shared UI component library (optional)
│       ├── package.json
│       ├── tsconfig.json
│       └── src/
│           ├── index.ts
│           └── components/
│
├── infra/                              # Infrastructure as Code
│   ├── docker/
│   │   ├── backend.Dockerfile
│   │   ├── frontend.Dockerfile          # only needed if not deploying the PWA to a static host/CDN
│   │   └── docker-compose.yml           # local MongoDB (+ Redis, if using BullMQ)
│   ├── k8s/                            # Kubernetes manifests (optional — skip if deploying to a PaaS)
│   │   ├── backend/
│   │   │   ├── deployment.yaml
│   │   │   ├── service.yaml
│   │   │   └── ingress.yaml
│   │   └── shared/
│   │       ├── configmap.yaml
│   │       └── secrets.yaml
│   └── terraform/                      # Terraform IaC (optional)
│       ├── main.tf
│       ├── variables.tf
│       └── modules/
│
├── scripts/                            # Monorepo-wide scripts
│   ├── setup-dev.sh                    # Development environment setup
│   ├── generate-api-client.sh          # NestJS OpenAPI → TypeScript client (optional path)
│   └── health-check.sh                 # Health check script
│
├── tools/                              # Custom tooling
│   └── generators/                     # Nx generators for scaffolding
│       └── backend-module/
│
├── docs/                               # Documentation
│   ├── spec/
│   │   └── idea.md
│   ├── design/
│   ├── prompts/
│   └── standards/
│       ├── api.md
│       ├── backend.md
│       ├── frontend.md
│       ├── monorepo-architecture.md    # This document
│       ├── monorepo-quick-reference.md
│       └── nx-guide.md
│
├── .editorconfig                       # Editor configuration
├── .gitignore
├── .prettierrc                         # Prettier config (shared)
├── .eslintrc.json                      # ESLint config (shared)
├── .nvmrc                              # Node version pin
├── nx.json                             # Nx configuration
├── package.json                        # Root package.json
├── pnpm-workspace.yaml                 # PNPM workspace config
├── tsconfig.base.json                  # Base TypeScript config
├── README.md                           # Monorepo documentation
└── LICENSE
```

### Key Structural Decisions

1. **`apps/`**: Contains the two deployable applications
   - `backend/` — NestJS API (auth, profiles, clothing-items, outfits, search, uploads)
   - `frontend/` — React PWA (the wardrobe app itself; there is currently no separate admin/organization app — add one under `apps/` only if that need materializes)
2. **`packages/`**: Shared libraries used across apps — chiefly `shared-types`, since both apps speak TypeScript
3. **`infra/`**: All infrastructure and deployment configurations
4. **`scripts/`**: Monorepo-wide automation scripts
5. **`tools/`**: Custom Nx generators
6. **`docs/`**: Centralized documentation

---

## 2.1 Node Version & Local Environment Management

### Overview

Unlike a polyglot (Python + JS) monorepo, this project has **one runtime** (Node.js) for both apps, so environment management is much lighter than a Python virtualenv setup:

- **Node version**: pinned once at the repo root via `.nvmrc` (or Volta), used by both `apps/backend` and `apps/frontend`
- **Package manager**: `pnpm` workspaces — a single `pnpm install` at the root installs everything for both apps and `packages/`
- **Database**: MongoDB runs via Docker Compose for local dev (or an Atlas free-tier cluster if you'd rather not run it locally) — no local "createdb" step, no schema migrations to apply before first boot
- **Object storage**: Cloudflare R2 is a cloud dependency in both dev and prod — there's no local emulator needed since presigned-URL uploads go straight from the browser to R2; just point dev at a dedicated dev bucket

### Node Version Pinning

**`.nvmrc`** (repo root):
```
20
```

```bash
# With nvm
nvm use

# With Volta (auto-switches per-directory, no manual `use` step)
volta pin node@20
```

### Local MongoDB via Docker Compose

**`infra/docker/docker-compose.yml`**:
```yaml
services:
  mongo:
    image: mongo:7
    restart: unless-stopped
    ports:
      - '27017:27017'
    volumes:
      - mongo-data:/data/db

  # Only needed if using BullMQ for background jobs (e.g. R2 cleanup queue)
  redis:
    image: redis:7-alpine
    restart: unless-stopped
    ports:
      - '6379:6379'

volumes:
  mongo-data:
```

```bash
# Start local Mongo (+ Redis)
docker compose -f infra/docker/docker-compose.yml up -d

# Stop
docker compose -f infra/docker/docker-compose.yml down

# Wipe local data
docker compose -f infra/docker/docker-compose.yml down -v
```

### Initial Setup

```bash
# 1. Navigate to monorepo root
cd digital-wardrobe

# 2. Use the pinned Node version
nvm use   # or: volta pin node@20

# 3. Install pnpm if you don't have it
corepack enable   # ships with Node 20+, activates the pnpm version pnpm-workspace.yaml expects

# 4. Install all dependencies (backend + frontend + packages) in one shot
pnpm install

# 5. Start local MongoDB
docker compose -f infra/docker/docker-compose.yml up -d

# 6. Copy env templates and fill in secrets (JWT secrets, R2 credentials, etc.)
cp apps/backend/.env.example apps/backend/.env
cp apps/frontend/.env.example apps/frontend/.env

# 7. Run migrate-mongo (index creation, any pending data migrations)
npm run migrate

# 8. Verify
node --version
pnpm --version
```

### Automated Setup Script

**`scripts/setup-dev.sh`**:
```bash
#!/bin/bash

set -e  # Exit on error

echo "🚀 Setting up Digital Wardrobe development environment..."

# Check Node version
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Install Node 20+ (see .nvmrc)."
    exit 1
fi

NODE_VERSION=$(node --version | sed 's/v//' | cut -d"." -f1)
if [ "$NODE_VERSION" -lt 20 ]; then
    echo "❌ Node 20+ is required. Found: v$NODE_VERSION"
    exit 1
fi
echo "✅ Node v$NODE_VERSION detected"

# Enable corepack (pnpm)
corepack enable

# Install dependencies
echo "📥 Installing dependencies..."
pnpm install

# Start local MongoDB
if command -v docker &> /dev/null; then
    echo "🐳 Starting local MongoDB..."
    docker compose -f infra/docker/docker-compose.yml up -d
else
    echo "⚠️  Docker not found — start MongoDB yourself or point MONGODB_URI at Atlas."
fi

# Copy env templates if missing
[ -f apps/backend/.env ] || cp apps/backend/.env.example apps/backend/.env
[ -f apps/frontend/.env ] || cp apps/frontend/.env.example apps/frontend/.env

echo ""
echo "✅ Development environment setup complete!"
echo ""
echo "Fill in secrets in apps/backend/.env (JWT secrets, R2 credentials), then run:"
echo "  npm run migrate"
echo "  npm run dev"
echo ""
```

```bash
chmod +x scripts/setup-dev.sh
./scripts/setup-dev.sh
```

### .gitignore Configuration

**Root `.gitignore`**:
```gitignore
# Node.js
node_modules/
.pnpm-store/
dist/
build/
coverage/

# Environment variables
.env
.env.local
.env.*.local

# IDE
.vscode/
.idea/
*.swp
*.swo
*~

# OS
.DS_Store
Thumbs.db

# Nx
.nx/

# PWA build artifacts
apps/frontend/dev-dist/
```

---

## 3. Backend Integration Rules

### 3.1 Repository/Service Pattern in Monorepo

The Repository/Service pattern from [backend.md](./backend.md) remains unchanged within `apps/backend/`:

```typescript
// apps/backend/src/modules/outfits/outfits.repository.ts
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { BaseRepository } from '@/core/base/base.repository';
import { Outfit, OutfitDocument } from './schemas/outfit.schema';

@Injectable()
export class OutfitsRepository extends BaseRepository<OutfitDocument> {
  constructor(@InjectModel(Outfit.name) model: Model<OutfitDocument>) {
    super(model);
  }
}
```

```typescript
// apps/backend/src/modules/outfits/outfits.service.ts
import { Injectable } from '@nestjs/common';
import { BaseService } from '@/core/base/base.service';
import { OutfitsRepository } from './outfits.repository';

@Injectable()
export class OutfitsService extends BaseService<OutfitDocument> {
  constructor(private readonly outfitsRepository: OutfitsRepository) {
    super(outfitsRepository);
  }
}
```

### 3.2 Database Migrations (migrate-mongo)

MongoDB is schemaless, so "migrations" here mean **index changes and one-off data backfills**, not DDL — most schema evolution just ships as a code change to the Mongoose schema.

**Location**: `apps/backend/migrations/`

**Configuration**: `apps/backend/migrate-mongo-config.js`
```javascript
module.exports = {
  mongodb: {
    url: process.env.MONGODB_URI,
    databaseName: process.env.MONGODB_DB_NAME,
  },
  migrationsDir: 'migrations',
  changelogCollectionName: 'changelog',
  useFileHash: false,
};
```

**Execution**:
```bash
# From monorepo root
nx run backend:migrate

# Or using migrate-mongo directly
cd apps/backend
npx migrate-mongo up
```

**Nx Target** (in `apps/backend/project.json`):
```json
{
  "targets": {
    "migrate": {
      "executor": "nx:run-commands",
      "options": {
        "command": "cd apps/backend && npx migrate-mongo up"
      }
    },
    "migrate:create": {
      "executor": "nx:run-commands",
      "options": {
        "command": "cd apps/backend && npx migrate-mongo create \"{args.description}\""
      }
    }
  }
}
```

### 3.3 Module Generation Script

**Location**: `apps/backend/src/scripts/generate-module.ts`

**Usage**:
```bash
# From monorepo root
nx run backend:generate-module --name=outfits

# Or use the Nest CLI directly for the base scaffold, then apply project conventions
cd apps/backend
nest g resource modules/outfits --no-spec
```

**Nx Target**:
```json
{
  "targets": {
    "generate-module": {
      "executor": "nx:run-commands",
      "options": {
        "command": "cd apps/backend && ts-node src/scripts/generate-module.ts {args.name}"
      }
    }
  }
}
```

### 3.4 Test Structure and Execution

**Test Location**: `apps/backend/test/` (e2e) and co-located `*.spec.ts` files next to the code they test

**Execution**:
```bash
# Run all backend unit tests
nx test backend

# Run e2e tests (against mongodb-memory-server, no real DB needed)
nx e2e backend

# Run with coverage
nx test backend --coverage
```

**Nx Target**:
```json
{
  "targets": {
    "test": {
      "executor": "nx:run-commands",
      "options": {
        "command": "cd apps/backend && jest",
        "cwd": "apps/backend"
      },
      "configurations": {
        "coverage": {
          "command": "cd apps/backend && jest --coverage"
        }
      }
    },
    "e2e": {
      "executor": "nx:run-commands",
      "options": {
        "command": "cd apps/backend && jest --config test/jest-e2e.json"
      }
    }
  }
}
```

### 3.5 Managing Node Dependencies

**Backend-Specific Dependencies**: `apps/backend/package.json`

**Shared TypeScript Libraries**: `packages/shared-types/`, `packages/ui-components/`

**Installation**:
```bash
# Install a backend-only dependency
cd apps/backend && pnpm add @nestjs/schedule

# Install everything across the workspace (root, apps, packages)
pnpm install
```

### 3.6 Shared TypeScript Types

**Location**: `packages/shared-types/`

**Purpose**: Share request/response types across `apps/backend` (as the DTO contract) and `apps/frontend` (as the API client contract) — one source of truth, hand-written, no code generation required since both sides are already TypeScript.

**Structure**:
```
packages/shared-types/
├── package.json
├── tsconfig.json
└── src/
    ├── index.ts
    ├── auth.types.ts
    ├── profile.types.ts
    ├── clothing-item.types.ts
    ├── outfit.types.ts
    └── common/
        ├── pagination.types.ts
        └── response.types.ts
```

**Example** (`packages/shared-types/src/clothing-item.types.ts`):
```typescript
export type ClothingCategory =
  | 'Top' | 'Bottom' | 'Dress' | 'Outerwear' | 'Footwear' | 'Accessory' | 'Other';

export type Season = 'Spring' | 'Summer' | 'Fall' | 'Winter' | 'All-season';

export interface ClothingItem {
  id: string;
  profileId: string;
  imageKeys: string[];
  category: ClothingCategory;
  colors: string[];
  seasons: Season[];
  brand?: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateClothingItemRequest {
  imageKeys: string[];
  category: ClothingCategory;
  colors?: string[];
  seasons?: Season[];
  brand?: string;
  description?: string;
}
```

**Usage in Backend** (a NestJS DTO implements the shared interface, so the two can never silently drift):
```typescript
// apps/backend/src/modules/clothing-items/dto/create-clothing-item.dto.ts
import { IsArray, IsEnum, IsOptional, IsString } from 'class-validator';
import type { CreateClothingItemRequest, ClothingCategory, Season } from '@shared-types';

export class CreateClothingItemDto implements CreateClothingItemRequest {
  @IsArray() @IsString({ each: true })
  imageKeys: string[];

  @IsEnum(['Top', 'Bottom', 'Dress', 'Outerwear', 'Footwear', 'Accessory', 'Other'])
  category: ClothingCategory;

  @IsOptional() @IsArray() colors?: string[];
  @IsOptional() @IsArray() seasons?: Season[];
  @IsOptional() @IsString() brand?: string;
  @IsOptional() @IsString() description?: string;
}
```

**Usage in Frontend**:
```typescript
// apps/frontend/src/api/items.api.ts
import type { ClothingItem, CreateClothingItemRequest } from '@shared-types';
import { apiClient } from './client';

export const createItem = (profileId: string, payload: CreateClothingItemRequest) =>
  apiClient.post<{ data: ClothingItem }>(`/profiles/${profileId}/items`, payload);
```

### 3.7 Local Import Paths

**Absolute Imports** (recommended, via TypeScript path aliases):
```typescript
// apps/backend/src/modules/outfits/outfits.service.ts
import { BaseService } from '@/core/base/base.service';
import { OutfitsRepository } from './outfits.repository';
import type { Outfit } from '@shared-types';
```

**Configuration** (`apps/backend/tsconfig.json`):
```json
{
  "compilerOptions": {
    "baseUrl": ".",
    "paths": {
      "@/*": ["src/*"],
      "@shared-types": ["../../packages/shared-types/src"]
    }
  }
}
```

---

## 4. Frontend Integration Rules

### 4.1 Feature Organization

Per [frontend.md](./frontend.md) and the app's own spec ([idea.md §7](../spec/idea.md)), the wardrobe PWA is organized by resource rather than by nested feature modules:

```
apps/frontend/src/
├── api/              # auth.api.ts, profiles.api.ts, items.api.ts, outfits.api.ts, uploads.api.ts
├── store/            # useAppStore.ts (Zustand: activeProfileId, authUser)
├── pages/            # LoginPage, ProfileSelectionPage, HomePage, ItemFormPage, OutfitBuilderPage, SearchPage
├── components/       # ItemCard, OutfitCard, ImageUploader, CategorySelect, ColorPicker, SeasonSelect, TopNav
├── hooks/            # useItems, useOutfits, useProfiles (TanStack Query)
├── pwa/              # registerSW.ts
└── types/            # local-only types; cross-cutting API types come from @shared-types
```

### 4.2 Path Aliases

**Configuration** (`apps/frontend/tsconfig.json`):
```json
{
  "compilerOptions": {
    "baseUrl": ".",
    "paths": {
      "@/*": ["src/*"],
      "@shared-types": ["../../packages/shared-types/src"],
      "@ui-components": ["../../packages/ui-components/src"]
    }
  }
}
```

**Vite Configuration** (`apps/frontend/vite.config.ts`):
```typescript
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import path from 'path'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'Digital Wardrobe',
        short_name: 'Wardrobe',
        display: 'standalone',
        icons: [/* 192, 512, maskable */],
      },
      workbox: {
        runtimeCaching: [
          { urlPattern: /^https:\/\/.*\.r2\.dev\/.*/, handler: 'CacheFirst', options: { cacheName: 'wardrobe-images' } },
          { urlPattern: /\/api\/profiles\/.*\/items/, handler: 'NetworkFirst', options: { cacheName: 'items-api' } },
        ],
      },
    }),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@shared-types': path.resolve(__dirname, '../../packages/shared-types/src'),
      '@ui-components': path.resolve(__dirname, '../../packages/ui-components/src'),
    },
  },
})
```

### 4.3 Shared UI Packages

**Location**: `packages/ui-components/` (optional)

**Purpose**: Only worth extracting once a second frontend app exists. With a single frontend app, keep components in `apps/frontend/src/components/`.

### 4.4 Shared TypeScript Types

Covered in [3.6](#36-shared-typescript-types) above — the same `packages/shared-types` package backs both apps.

### 4.5 Exposing Backend DTOs to the Frontend

**Strategy A — hand-written shared types (recommended for this project's size)**: author types once in `packages/shared-types`, have backend DTOs `implements` them, import them directly in the frontend API layer. No generation step, no build order to manage beyond "build `shared-types` before `frontend`" (which Nx's `dependsOn: ["^build"]` already handles).

**Strategy B — generated client from OpenAPI (optional, for larger APIs)**: NestJS's `@nestjs/swagger` already produces an OpenAPI schema; feed it to `openapi-typescript` if the surface area grows large enough that hand-written types become a maintenance burden.

**Script** (`scripts/generate-api-client.sh`):
```bash
#!/bin/bash

# Dump the running NestJS app's OpenAPI schema
curl -s http://localhost:3000/api/docs-json -o apps/backend/openapi.json

# Generate TypeScript types from it
npx openapi-typescript apps/backend/openapi.json --output packages/shared-types/src/generated.ts
```

**Nx Target**:
```json
{
  "targets": {
    "generate-api-client": {
      "executor": "nx:run-commands",
      "options": {
        "command": "bash scripts/generate-api-client.sh"
      }
    }
  }
}
```

**Workflow**:
1. Update a Mongoose schema / DTO in the backend
2. Update the matching interface in `packages/shared-types` (or run `nx run generate-api-client` if using Strategy B)
3. Frontend picks up the new/changed type via the `@shared-types` path alias — TypeScript flags any consumer that's now out of sync

---

## 5. Task Pipelines

### 5.1 Nx Task Configuration

**Root `nx.json`**:
```json
{
  "tasksRunnerOptions": {
    "default": {
      "runner": "nx/tasks-runners/default",
      "options": {
        "cacheableOperations": ["build", "test", "lint", "typecheck"]
      }
    }
  },
  "targetDefaults": {
    "build": {
      "dependsOn": ["^build"],
      "outputs": ["{projectRoot}/dist"]
    },
    "test": {
      "dependsOn": ["^build"],
      "inputs": ["default", "^default"]
    },
    "lint": {
      "inputs": ["default", "{workspaceRoot}/.eslintrc.json"]
    }
  }
}
```

### 5.2 Backend Project Configuration

**`apps/backend/project.json`**:
```json
{
  "name": "backend",
  "sourceRoot": "apps/backend/src",
  "projectType": "application",
  "targets": {
    "serve": {
      "executor": "nx:run-commands",
      "options": {
        "command": "cd apps/backend && nest start --watch"
      }
    },
    "build": {
      "executor": "nx:run-commands",
      "outputs": ["{projectRoot}/dist"],
      "options": {
        "command": "cd apps/backend && nest build"
      }
    },
    "test": {
      "executor": "nx:run-commands",
      "options": {
        "command": "cd apps/backend && jest --coverage"
      }
    },
    "e2e": {
      "executor": "nx:run-commands",
      "options": {
        "command": "cd apps/backend && jest --config test/jest-e2e.json"
      }
    },
    "lint": {
      "executor": "nx:run-commands",
      "options": {
        "command": "cd apps/backend && eslint 'src/**/*.ts'"
      }
    },
    "format": {
      "executor": "nx:run-commands",
      "options": {
        "command": "cd apps/backend && prettier --write 'src/**/*.ts'"
      }
    },
    "typecheck": {
      "executor": "nx:run-commands",
      "options": {
        "command": "cd apps/backend && tsc --noEmit"
      }
    },
    "migrate": {
      "executor": "nx:run-commands",
      "options": {
        "command": "cd apps/backend && npx migrate-mongo up"
      }
    },
    "migrate:create": {
      "executor": "nx:run-commands",
      "options": {
        "command": "cd apps/backend && npx migrate-mongo create '{args.description}'"
      }
    },
    "generate-module": {
      "executor": "nx:run-commands",
      "options": {
        "command": "cd apps/backend && ts-node src/scripts/generate-module.ts {args.name}"
      }
    }
  }
}
```

### 5.3 Frontend Project Configuration

**`apps/frontend/project.json`**:
```json
{
  "name": "frontend",
  "sourceRoot": "apps/frontend/src",
  "projectType": "application",
  "targets": {
    "serve": {
      "executor": "@nx/vite:dev-server",
      "options": {
        "buildTarget": "frontend:build",
        "port": 5173
      }
    },
    "build": {
      "executor": "@nx/vite:build",
      "outputs": ["{projectRoot}/dist"],
      "options": {
        "outputPath": "apps/frontend/dist"
      }
    },
    "test": {
      "executor": "@nx/vite:test",
      "options": {
        "config": "apps/frontend/vite.config.ts"
      }
    },
    "lint": {
      "executor": "@nx/eslint:lint",
      "options": {
        "lintFilePatterns": ["apps/frontend/src/**/*.{ts,tsx}"]
      }
    },
    "typecheck": {
      "executor": "nx:run-commands",
      "options": {
        "command": "cd apps/frontend && tsc --noEmit"
      }
    }
  }
}
```

### 5.4 Monorepo Commands

**Root `package.json`**:
```json
{
  "name": "digital-wardrobe-monorepo",
  "version": "1.0.0",
  "scripts": {
    "dev": "nx run-many --target=serve --projects=backend,frontend --parallel",
    "dev:backend": "nx serve backend",
    "dev:frontend": "nx serve frontend",

    "build": "nx run-many --target=build --all",
    "build:backend": "nx build backend",
    "build:frontend": "nx build frontend",

    "test": "nx run-many --target=test --all",
    "test:backend": "nx test backend",
    "test:frontend": "nx test frontend",
    "test:affected": "nx affected --target=test",

    "lint": "nx run-many --target=lint --all",
    "lint:affected": "nx affected --target=lint",

    "format": "nx run-many --target=format --all",

    "typecheck": "nx run-many --target=typecheck --all",

    "migrate": "nx migrate backend",
    "migrate:create": "nx migrate:create backend --args=\"--description='migration name'\"",
    "seed": "nx run backend:seed",

    "generate:module": "nx generate-module backend --args=\"--name=module-name\"",
    "generate:api-client": "nx generate-api-client",

    "graph": "nx graph",
    "affected:graph": "nx affected:graph"
  }
}
```

### 5.5 Command Orchestration

#### `nx dev` — Start Development Servers

**Command**: `npm run dev`

**What it does**:
1. Starts the NestJS API on `http://localhost:3000` with hot reload (`nest start --watch`)
2. Starts the Vite dev server on `http://localhost:5173` with HMR
3. Runs both in parallel

**Nx Execution**:
```bash
nx run-many --target=serve --projects=backend,frontend --parallel
```

#### `nx build` — Build All Projects

1. Builds `shared-types` first (dependency order, via `dependsOn: ["^build"]`)
2. Builds the backend (`nest build`)
3. Builds the frontend production bundle (Vite, including the service worker via `vite-plugin-pwa`)

#### `nx test` — Run All Tests

1. Runs backend Jest unit tests + Supertest e2e tests (against `mongodb-memory-server`)
2. Runs frontend Vitest suite
3. Generates coverage reports

#### `nx lint` / `nx format` / `nx typecheck`

Runs ESLint / Prettier / `tsc --noEmit` across both apps — a single shared `.eslintrc.json` and `.prettierrc` at the root keep both apps consistent.

#### `nx migrate` — Run Database Migrations

```bash
nx migrate backend
```

Applies pending `migrate-mongo` migrations (index changes / data backfills) against `MONGODB_URI`.

---

## 6. Dev Environment

### 6.1 Local Development Setup

**Prerequisites**:
- Node.js 20+ (see `.nvmrc`)
- MongoDB 7+ (via Docker Compose locally, or an Atlas cluster)
- pnpm (package manager, via `corepack enable`)
- A Cloudflare R2 bucket + API token (dev bucket recommended, separate from prod)

**Initial Setup**:
```bash
# Clone repository
git clone <repo-url>
cd digital-wardrobe

# Use pinned Node version
nvm use

# Install dependencies
corepack enable
pnpm install

# Start local MongoDB
docker compose -f infra/docker/docker-compose.yml up -d

# Configure environment
cp apps/backend/.env.example apps/backend/.env
cp apps/frontend/.env.example apps/frontend/.env
# fill in MONGODB_URI, JWT secrets, R2 credentials in apps/backend/.env

# Apply migrations (index setup)
npm run migrate

# Start development servers
npm run dev
```

**Quick Setup (Automated)**:
```bash
./scripts/setup-dev.sh
```

### 6.2 Hot Reload

**Backend** (NestJS):
- `nest start --watch` recompiles and restarts on file changes in `apps/backend/src/`

**Frontend** (Vite):
- Hot Module Replacement (HMR)
- Instant updates on file save
- Preserves component state

### 6.3 Single Command Dev

**Command**: `npm run dev`

**What happens**:
1. Nx starts both `backend:serve` and `frontend:serve` in parallel
2. Backend runs on `http://localhost:3000`
3. Frontend runs on `http://localhost:5173`
4. Frontend proxies API requests to the backend (configured in Vite)

**Vite Proxy Configuration** (`apps/frontend/vite.config.ts`):
```typescript
export default defineConfig({
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
    },
  },
})
```

### 6.4 Shared Environment Variables

**Backend `.env`** (`apps/backend/.env`) — see [idea.md §10](../spec/idea.md):
```bash
MONGODB_URI=mongodb://localhost:27017/digital-wardrobe
JWT_ACCESS_SECRET=
JWT_REFRESH_SECRET=
JWT_ACCESS_EXPIRY=15m
JWT_REFRESH_EXPIRY=7d
R2_ACCOUNT_ID=
R2_ACCESS_KEY_ID=
R2_SECRET_ACCESS_KEY=
R2_BUCKET=
R2_PUBLIC_URL_BASE=
CLIENT_ORIGIN=http://localhost:5173   # for CORS
```

**Frontend `.env`** (`apps/frontend/.env`):
```bash
VITE_API_BASE_URL=http://localhost:3000
```

**Loading Strategy**:
- Each app loads only its own `.env` — there is no shared root `.env`, since the two apps' variables don't overlap (Mongo/JWT/R2 secrets are backend-only; the frontend only needs the API base URL)
- Backend: `@nestjs/config`, validated at boot
- Frontend: Vite's built-in `import.meta.env` loading (only `VITE_`-prefixed vars are exposed to client code)

---

## 7. CI/CD Integration

### 7.1 GitHub Actions Workflow

**`.github/workflows/ci.yml`**:
```yaml
name: CI

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main, develop]

jobs:
  affected:
    runs-on: ubuntu-latest

    services:
      mongo:
        image: mongo:7
        ports:
          - 27017:27017

    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version-file: '.nvmrc'

      - name: Install pnpm
        uses: pnpm/action-setup@v3
        with:
          version: 9

      - name: Install dependencies
        run: pnpm install --frozen-lockfile

      - name: Derive appropriate SHAs for base and head
        uses: nrwl/nx-set-shas@v4

      - name: Lint affected projects
        run: npx nx affected --target=lint --parallel=3

      - name: Typecheck affected projects
        run: npx nx affected --target=typecheck --parallel=3

      - name: Test affected projects
        run: npx nx affected --target=test --parallel=3
        env:
          MONGODB_URI: mongodb://localhost:27017/digital-wardrobe-test

      - name: Build affected projects
        run: npx nx affected --target=build --parallel=3
```

**Key Features**:
1. **Affected Commands**: Only runs tasks on changed projects
2. **Mongo service container**: e2e tests can hit a real MongoDB instance without any extra setup (unit tests still use `mongodb-memory-server` in-process, so most of the suite doesn't even need this)
3. **Caching**: Nx caches results for faster CI runs
4. **SHA Detection**: Automatically detects base and head commits for affected detection

### 7.2 Deployment Workflows

**Backend Deployment** (`.github/workflows/deploy-backend.yml`):
```yaml
name: Deploy Backend

on:
  push:
    branches: [main]
    paths:
      - 'apps/backend/**'
      - 'packages/shared-types/**'

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - name: Build Docker image
        run: docker build -f infra/docker/backend.Dockerfile -t backend:latest .

      - name: Push to registry
        run: docker push backend:latest

      - name: Deploy
        run: |
          # e.g. `kubectl apply -f infra/k8s/backend/` or a PaaS deploy CLI (Render/Fly/Railway)
          echo "deploy backend"
```

**Backend Dockerfile** (`infra/docker/backend.Dockerfile`, multi-stage):
```dockerfile
FROM node:20-alpine AS build
WORKDIR /app
COPY . .
RUN corepack enable && pnpm install --frozen-lockfile
RUN pnpm --filter shared-types build && pnpm --filter backend build

FROM node:20-alpine AS runner
WORKDIR /app
COPY --from=build /app/apps/backend/dist ./dist
COPY --from=build /app/apps/backend/package.json ./
COPY --from=build /app/node_modules ./node_modules
EXPOSE 3000
CMD ["node", "dist/main.js"]
```

**Frontend Deployment** (`.github/workflows/deploy-frontend.yml`):
```yaml
name: Deploy Frontend

on:
  push:
    branches: [main]
    paths:
      - 'apps/frontend/**'
      - 'packages/shared-types/**'

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version-file: '.nvmrc'

      - name: Install pnpm
        uses: pnpm/action-setup@v3
        with:
          version: 9

      - name: Build frontend
        run: |
          pnpm install --frozen-lockfile
          npx nx build frontend

      # A PWA is static output — deploy to any static host/CDN (Cloudflare Pages fits
      # naturally alongside R2). Swap for your platform's deploy action.
      - name: Deploy to Cloudflare Pages
        uses: cloudflare/pages-action@v1
        with:
          apiToken: ${{ secrets.CLOUDFLARE_API_TOKEN }}
          accountId: ${{ secrets.CLOUDFLARE_ACCOUNT_ID }}
          projectName: digital-wardrobe
          directory: apps/frontend/dist
```

---

## 8. Extra Recommendations

### 8.1 Backend Auto-Generation Scripts Integration

**Nx Generator for Backend Modules**:

**Location**: `tools/generators/backend-module/`

**Usage**:
```bash
nx generate @digital-wardrobe/backend-module --name=outfits
```

**Implementation**:
```typescript
// tools/generators/backend-module/index.ts
import { Tree, formatFiles, generateFiles } from '@nx/devkit'
import * as path from 'path'

export default async function (tree: Tree, schema: { name: string }) {
  const templatePath = path.join(__dirname, 'files')
  const targetPath = `apps/backend/src/modules/${schema.name}`

  generateFiles(tree, templatePath, targetPath, {
    name: schema.name,
    className: capitalize(schema.name),
  })

  await formatFiles(tree)
}
```

The template under `files/` should scaffold `*.module.ts`, `*.controller.ts`, `*.service.ts`, `*.repository.ts`, `schemas/*.schema.ts`, and `dto/` — mirroring the structure documented in [backend.md](./backend.md).

### 8.2 Shared API Client Generator (OpenAPI → TypeScript)

Covered in [4.5](#45-exposing-backend-dtos-to-the-frontend) — use only if `packages/shared-types` hand-written types stop scaling with the API surface.

### 8.3 Shared ESLint/Prettier Configs

**ESLint** (`.eslintrc.json`):
```json
{
  "root": true,
  "extends": ["@nx"],
  "overrides": [
    {
      "files": ["*.ts", "*.tsx"],
      "extends": ["plugin:@nx/typescript", "plugin:@typescript-eslint/recommended"],
      "rules": {}
    }
  ]
}
```

**Prettier** (`.prettierrc`):
```json
{
  "singleQuote": true,
  "trailingComma": "all",
  "printWidth": 100
}
```

### 8.4 Code Owners

**`.github/CODEOWNERS`**:
```
# Backend
/apps/backend/ @backend-team

# Frontend
/apps/frontend/ @frontend-team
/packages/ui-components/ @frontend-team

# Shared
/packages/shared-types/ @backend-team @frontend-team

# Infrastructure
/infra/ @devops-team
/.github/workflows/ @devops-team

# Documentation
/docs/ @tech-writers
```

### 8.5 Dependency Graph Visualization

**Command**:
```bash
nx graph
```

**Output**: Interactive web UI showing project dependencies

**Example Graph**:
```
frontend → shared-types
frontend → ui-components (optional)
backend → shared-types
```

Notably flatter than a multi-frontend, polyglot graph — there's no cross-language edge to reason about, and only one shared package matters day-to-day.

---

## 9. Migration Strategy

### 9.1 From Separate Repos to Monorepo

**Step 1: Setup Monorepo Structure**
```bash
mkdir digital-wardrobe
cd digital-wardrobe

npx create-nx-workspace@latest . --preset=empty

mkdir -p apps/backend apps/frontend packages infra scripts docs
```

**Step 2: Move Backend**
```bash
cp -r /path/to/backend-repo/* apps/backend/
# Update tsconfig path aliases, .env paths
```

**Step 3: Move Frontend**
```bash
cp -r /path/to/frontend-repo/* apps/frontend/
# Update tsconfig paths, vite.config.ts
```

**Step 4: Create Shared Types Package**
```bash
nx generate @nx/js:library shared-types --directory=packages/shared-types

# Extract shared request/response shapes from backend DTOs into packages/shared-types
```

**Step 5: Configure Nx**
```bash
# Add project.json for each app
# Configure nx.json
# Update root package.json scripts
```

**Step 6: Test Everything**
```bash
nx test backend
nx test frontend
npm run dev   # integration smoke test
```

### 9.2 Incremental Adoption

**Phase 1**: Move code into monorepo structure (keep existing workflows)
**Phase 2**: Add Nx configuration (enable caching)
**Phase 3**: Extract `packages/shared-types` (remove type duplication)
**Phase 4**: Implement affected commands (optimize CI/CD)
**Phase 5**: Add custom generators (improve DX)

---

## 10. Summary

### Key Benefits

1. **Unified Codebase**: Single source of truth for backend and frontend
2. **Shared Types, Not Generated Ones**: One TypeScript interface, imported on both sides — no cross-language codegen step to keep in sync
3. **Efficient CI/CD**: Only test/build affected projects
4. **Better DX**: Single command to start entire stack
5. **Consistent Standards**: Unified linting (ESLint), formatting (Prettier), and testing (Jest/Vitest) across both apps
6. **Simple Runtime Story**: One language, one package manager, one version pin — no virtualenv/interpreter juggling
7. **Scalability**: Easy to add a second frontend app or another backend module later, following the same conventions

### Quick Start Commands

```bash
# Install dependencies
pnpm install

# Start development
npm run dev

# Run tests
npm run test

# Lint code
npm run lint

# Build for production
npm run build

# Run migrations
npm run migrate

# View dependency graph
npm run graph
```

### Next Steps

1. **Setup Nx workspace** following the folder structure above
2. **Scaffold `apps/backend`** (NestJS) and **`apps/frontend`** (Vite + React + PWA plugin)
3. **Create `packages/shared-types`** and wire the first resource (e.g. `Profile`) through both apps
4. **Configure Nx targets** for all tasks
5. **Set up CI/CD** with affected commands and a Mongo service container for e2e tests
6. **Document workflows** for team onboarding

---

## Appendix

### A. Useful Nx Commands

```bash
# Show project dependency graph
nx graph

# Show affected projects
nx affected:graph

# Run command on specific project
nx <target> <project>

# Run command on multiple projects
nx run-many --target=<target> --projects=<project1>,<project2>

# Run command on all projects
nx run-many --target=<target> --all

# Run command on affected projects only
nx affected --target=<target>

# Clear Nx cache
nx reset

# Show project info
nx show project <project-name>
```

### B. Troubleshooting

**Issue**: Nx cache causing stale builds
**Solution**: `nx reset` to clear cache

**Issue**: Backend can't connect to MongoDB
**Solution**: Confirm the local container is running (`docker compose ps`) and `MONGODB_URI` in `apps/backend/.env` matches

**Issue**: TypeScript path aliases not resolving
**Solution**: Verify `tsconfig.json` paths and Vite alias config match

**Issue**: Hot reload not working
**Solution**: Check file watchers and restart dev servers

### C. Resources

- [Nx Documentation](https://nx.dev)
- [NestJS Documentation](https://docs.nestjs.com)
- [Mongoose Documentation](https://mongoosejs.com)
- [Vite Documentation](https://vitejs.dev)
- [vite-plugin-pwa](https://vite-pwa-org.netlify.app)
- [openapi-typescript](https://github.com/drwpow/openapi-typescript)
