# Frontend Codebase Documentation

> **Note**: This documentation applies to all frontend React apps in the monorepo:
> - `apps/admin/` - SuperAdmin app (system-wide management)
> - `apps/frontend/` - Student app (learning experience)
> - `apps/organization/` - Org Admin app (organization management)
>
> All three apps share the same folder structure, patterns, and tech stack.

## Folder Structure

The codebase follows a feature-based architecture with atomic design principles.

```
src/
├── App.tsx                 # Main app component with AuthProvider
├── main.tsx                # Entry point with BrowserRouter + Toaster
├── index.css               # Global styles with CSS variables
├── assets/                 # Static assets (images, SVGs, icons)
├── components/             # Reusable UI components
│   ├── ui/                 # Atomic UI components (shadcn/ui)
│   └── custom/             # Custom application components
├── hooks/                  # Custom React hooks
├── molecules/              # Composed components (atomic design)
├── modules/                # Feature-based modules
│   ├── auth/               # Authentication module
│   │   ├── authLayout.tsx  # Auth routes layout
│   │   ├── authContext.ts  # Auth state (login, forgot password)
│   │   └── Login.tsx       # Login page
│   └── Dashboard.tsx       # Dashboard page
├── routes/                 # Routing configuration
│   ├── RootRoute.tsx       # Root router with protected/open routes
│   └── RouteContext.ts     # Auth context (hasSession, logout)
├── services/               # API services and utilities
│   ├── api/                # API request/response handlers
│   ├── context.container.tsx # Context container utility
│   ├── localstorage.storage.ts
│   ├── session.storage.ts
│   └── cookie.storage.ts
├── templates/              # Layout templates
│   ├── ProtectedLayout.tsx # Protected routes wrapper
│   └── index.ts            # Export barrel
├── translations/           # Internationalization files
├── types/                  # TypeScript type definitions
└── utils/                  # Utility functions
```

---

## Routing Architecture

### Authentication Flow

```
App.tsx
    └── AuthProvider (from routes/RouteContext.ts)
            └── RootRoutes (from routes/RootRoute.tsx)
                    ├── hasSession === true  → ProtectedRoutes
                    │                               └── ProtectedLayout
                    │                                       └── /dashboard/* → Dashboard
                    │
                    └── hasSession === false → OpenRoutes
                                                    └── AuthLayout
                                                            └── /login → Login
```

### Key Components

| Component | Location | Purpose |
|-----------|----------|---------|
| `AuthProvider` | `routes/RouteContext.ts` | Manages `hasSession` state, logout action |
| `RootRoutes` | `routes/RootRoute.tsx` | Conditional routing based on auth state |
| `ProtectedLayout` | `templates/ProtectedLayout.tsx` | Wrapper for authenticated routes |
| `AuthLayout` | `modules/auth/authLayout.tsx` | Auth routes with `SessionProvider` |
| `SessionProvider` | `modules/auth/authContext.ts` | Login, forgotPassword, reset, create actions |

---

## Design Patterns

### 1. Context Container Pattern

State management using `ContextContainer` utility:

```typescript
import { ContextContainer, LocalStorage } from '@/services'

export const { useContext: useAuth, Provider: AuthProvider } = 
  ContextContainer(() => {
    const [state, dispatch] = useReducer(reducer, initialState)
    return { state, actions: { logout: () => dispatch({ type: "LOGOUT" }) } }
  })
```

### 2. Feature Module Structure

Each feature module contains:
- `[feature]Context.ts` - State management with useReducer
- `[feature]Layout.tsx` - Route layout with nested routes
- Page components (e.g., `Login.tsx`, `Dashboard.tsx`)
- `components/` - Feature-specific components (optional)

### 3. Protected vs Open Routes

Routes are conditionally rendered based on `hasSession`:
- **Protected Routes**: Require authentication, wrapped in `ProtectedLayout`
- **Open Routes**: Public access (login, forgot password, etc.)

---

## Tech Stack

### Core
| Technology | Version | Purpose |
|------------|---------|---------|
| React | 18.3.1 | UI library |
| TypeScript | 5.6.3 | Type safety |
| Vite | 5.4.11 | Build tool |

### Styling
| Technology | Purpose |
|------------|---------|
| Tailwind CSS | Utility-first CSS |
| shadcn/ui | Component library (via Radix) |
| Framer Motion | Animations |
| Lucide React | Icons |

### State & Routing
| Technology | Purpose |
|------------|---------|
| React Context + useReducer | State management |
| React Router DOM 6.28 | Client-side routing |

### Forms & Data
| Technology | Purpose |
|------------|---------|
| React Hook Form | Form handling |
| Zod | Schema validation |
| Axios | HTTP client |
| TanStack React Table | Table management |

---

## Core Standards

### Naming Conventions
| Type | Convention | Example |
|------|------------|---------|
| Components | PascalCase | `LoginPage.tsx`, `DataTable.tsx` |
| Contexts | camelCase with suffix | `authContext.ts`, `sessionContext.ts` |
| Hooks | camelCase with `use` prefix | `useAuth`, `useSession` |
| Utilities | camelCase | `helpers.ts`, `cn.ts` |

### Path Aliases
```typescript
@/          → src/
@assets/    → src/assets/
@services/  → src/services/
@utils/     → src/utils/
@templates/ → src/templates/
```

### Development Commands
```bash
npm run dev:frontend    # Start dev server (localhost:3000)
npm run build           # Production build
npm run preview         # Preview production build
```

---

## Adding a New Feature Module

1. Create folder: `src/modules/[feature]/`
2. Create context: `[feature]Context.ts` using `ContextContainer`
3. Create layout: `[feature]Layout.tsx` with nested routes
4. Create pages: Individual page components
5. Add to router: Update `RootRoute.tsx` with new routes