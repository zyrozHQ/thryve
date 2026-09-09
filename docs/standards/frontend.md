# Frontend Architecture Standard (React)

Generic reference for a React + TypeScript web frontend, regardless of which project it's applied to — and regardless of whether the project has one at all (a project with native-only clients has no use for this file; check `README.md`'s Tech Stack). If a workspace has more than one frontend app (e.g. a customer-facing app and an internal admin app), each follows this same structure independently.

## Folder Structure

Feature-based, not layer-based — a feature's API calls, hooks, and pages live together instead of being split across parallel `api/`/`hooks/`/`pages/` trees.

```
src/
├── App.tsx                  # root component, providers
├── main.tsx                 # entry point (router, global providers)
├── index.css                # global styles / CSS variables
├── core/                    # cross-cutting infra, not feature-specific
│   ├── api/
│   │   └── client.ts        # HTTP client — the only place raw fetch/axios calls live
│   ├── theme/                # design tokens, if this project has a design system (docs/spec/design-system.md)
│   └── storage/              # localStorage/sessionStorage/cookie wrappers, if needed
├── components/               # reusable, cross-feature UI components
├── features/
│   └── <feature>/
│       ├── api.ts            # this feature's API calls + query/mutation hooks
│       ├── types.ts          # request/response types (or import from packages/shared-types)
│       ├── components/       # feature-local components
│       └── <Feature>Page.tsx # route-level component
├── routes/                   # routing configuration
└── utils/
```

## Design Patterns

### API layer
- All HTTP calls go through `core/api/client.ts` — never a raw `fetch`/`axios` call inside a component.
- Per-feature hooks (e.g. TanStack Query) wrap the client call: `useFeature()` for reads, `useCreateFeature()`/`useUpdateFeature()` for writes — components consume the hook, never the client directly.
- Response shapes match the backend's envelope (`{ data: T }`, `{ data: T[], meta }`) — see `docs/standards/api.md`. Errors decode the RFC 9457 `problem+json` body into a typed error the UI can branch on (validation errors vs. not-found vs. server error).

### State management
- Server state (anything that comes from the API) lives in the query library's cache (e.g. TanStack Query) — don't duplicate it into a separate global store.
- Local/UI-only state (a form draft, a toggled panel) is component state or a small feature-scoped context — reach for a global store only once genuine cross-feature UI state shows up, not by default.

### Routing
- One router config, route-level code-splitting per feature page.
- If the project has authenticated and public routes, a single top-level split (protected layout vs. open layout) driven by one auth-state source — don't scatter auth checks through individual pages.

### Component conventions
- Functional components, typed props interfaces (no implicit `any` props).
- Reusable/cross-feature UI in `components/`; anything specific to one feature stays in that feature's folder.
- Presentational components stay free of data-fetching — a page component fetches (via its feature's hook) and passes data down.

## Tech Stack (generic default — confirm against `README.md`)

| Concern | Default choice |
|---|---|
| Framework | React + TypeScript |
| Build tool | Vite |
| Styling | Tailwind CSS (+ a headless component layer like Radix/shadcn, if the project wants pre-built primitives) |
| Server state | TanStack Query |
| Routing | React Router |
| Forms | React Hook Form + a schema validator (e.g. Zod) sharing the same schema shape as the backend DTO where practical |
| HTTP client | `fetch` or `axios`, wrapped in `core/api/client.ts` |

## Core Standards

### Naming
| Type | Convention | Example |
|---|---|---|
| Components | PascalCase | `LoginPage.tsx`, `DataTable.tsx` |
| Hooks | camelCase, `use` prefix | `useFeature`, `useAuth` |
| API/util modules | camelCase | `client.ts`, `formatDate.ts` |

### Path aliases
```typescript
@/           → src/
@components/ → src/components/
@features/   → src/features/
```
Declared once in `tsconfig.json`/`vite.config.ts`; keep them shallow (2–3 aliases) rather than one per folder.

### Shared types
- Types shared with a backend in the same Nx workspace live in `packages/shared-types` (see `docs/standards/monorepo.md`), imported via its path alias rather than hand-duplicated interfaces that can drift from the DTOs they mirror.

## Adding a New Feature

1. Create `src/features/<feature>/`
2. Add `api.ts` (calls through `core/api/client.ts`) and `types.ts` (or import shared types)
3. Add the page component(s) and any feature-local `components/`
4. Register the route(s)
5. Test the feature's hooks/components

## Testing

- Component/hook tests: React Testing Library — assert on behavior (what the user sees/can do), not internal state.
- E2E, if the project has it: a real-browser tool (e.g. Playwright) against a real or in-memory-backed backend.
