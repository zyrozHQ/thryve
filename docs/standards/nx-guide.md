# Understanding Nx in Your Monorepo

This guide explains how Nx orchestrates your monorepo, how commands work, and the purpose of each configuration file.

## 1. The Core Concept

Nx is a smart build system that treats your repository as a graph of projects. Instead of running scripts in isolation, Nx understands how projects depend on each other.

### The Graph
In your repo, the graph looks like this:
```mermaid
graph TD
    admin[apps/admin] --> shared-types[packages/shared-types]
    admin --> backend[apps/backend] 
    frontend[apps/frontend] --> shared-types
    frontend --> backend
    organization[apps/organization] --> shared-types
    organization --> backend
    backend --> python-shared[packages/python-shared]
```

> **Note**: All three frontend apps (admin, frontend, organization) share the same structure and connect to the backend via API proxy.

## 2. Configuration Files Explained

### `nx.json` (The Brain)
Located at the root, this file controls global behavior. Let's break down your specific `nx.json`:

#### 1. `tasksRunnerOptions`
This defines **HOW** tasks are executed and cached.
```json
"tasksRunnerOptions": {
  "default": {
    "runner": "nx/tasks-runners/default",
    "options": {
      "cacheableOperations": ["build", "test", "lint", "typecheck"]
    }
  }
}
```
- **`cacheableOperations`**: This is the most important part. It tells Nx: "If I run `build` or `test` twice with the same code, don't run it again—just give me the saved output."
- **Note**: We don't cache `serve` because a dev server needs to run indefinitely and shouldn't be cached.

#### 2. `targetDefaults`
This defines **dependencies between tasks**. It sets the rules for the execution order.
```json
"targetDefaults": {
  "build": {
    "dependsOn": ["^build"],
    "outputs": ["{projectRoot}/dist"]
  },
  "test": {
    "dependsOn": ["^build"],
    "inputs": ["default", "^default"]
  }
}
```
- **`dependsOn: ["^build"]`**: The `^` means "dependencies". So, "Before you build *this* project, build all its *dependencies* first."
  - Example: If `frontend` depends on `shared-types`, running `nx build frontend` will automatically build `shared-types` first.
- **`outputs`**: Tells Nx where the build artifacts go. If the output folder exists and matches the cache, Nx restores it instantly.

#### 3. `namedInputs`
This defines **WHAT** affects the cache. It's like a smart `.gitignore` for the build system.
```json
"namedInputs": {
  "default": ["{projectRoot}/**/*", "sharedGlobals"],
  "production": [
    "default",
    "!{projectRoot}/**/?(*.)+(spec|test).[jt]s?(x)?(.snap)"
  ]
}
```
- **`default`**: Says "Everything in the project folder affects the cache."
- **`production`**: Says "Everything in `default` EXCEPT test files."
  - Why? If you change a test file, you don't need to re-build the app for production. Nx is smart enough to know that.

### `project.json` (The Project Definition)
Located in each project folder (e.g., `apps/backend/project.json`). This is where you define **targets** (tasks) for that specific project.

It replaces the need for complex scripts in `package.json` for each app.

**Example (`apps/backend/project.json`):**
```json
{
  "targets": {
    "serve": {
      "executor": "nx:run-commands",
      "options": {
        "command": "source ../../.venv/bin/activate && uvicorn main:app --reload"
      }
    }
  }
}
```

### `package.json` (The Root Orchestrator)
Located at the root. It defines shortcuts to run Nx commands.

**Example:**
```json
"scripts": {
  "dev:backend": "nx serve backend"
}
```
When you run `npm run dev:backend`, it tells Nx to look for the `serve` target in the `backend` project.

## 3. How a Command Execution Works

Let's trace what happens when you run `npm run dev:backend`:

1. **NPM**: Executes `nx serve backend`.
2. **Nx**: Looks up `backend` in the workspace.
3. **Nx**: Reads `apps/backend/project.json` to find the `serve` target.
4. **Nx**: Checks `nx.json` for any `targetDefaults` (e.g., dependencies).
5. **Nx**: Executes the command defined in the target (`uvicorn main:app...`).

### The "Run Many" Magic
When you run `npm run dev` (which runs `nx run-many ...`):

1. **Nx** identifies all projects requested (`backend`, `frontend`).
2. **Nx** looks at the dependency graph.
3. **Nx** schedules tasks in parallel (because `serve` usually doesn't depend on other `serve` tasks).
4. **Nx** streams output from both to your terminal.

## 4. Caching (The Superpower)

Nx remembers what you've run.

If you run `nx test backend`:
1. Nx calculates a **hash** based on:
   - Source files in `apps/backend`
   - Source files in `packages/python-shared` (since backend depends on it)
   - Configuration files
   - Environment variables
2. If this hash matches a previous run, Nx **skips execution** and instantly replays the output from cache.
3. If not, it runs the command and stores the result.

## 5. Affected Commands

Since Nx knows the graph, it can run commands only on what changed.

**Scenario**: You modify `packages/python-shared/src/utils.py`.

Running `nx affected --target=test` will:
1. Detect change in `python-shared`.
2. See that `backend` depends on `python-shared`.
3. Run tests for **both** `python-shared` and `backend`.
4. Skip tests for `frontend` (unaffected).

## Summary Table

| File | Scope | Purpose |
|------|-------|---------|
| `nx.json` | Global | Caching rules, task dependencies, global defaults |
| `project.json` | Project | Defines tasks (build, test, serve) for a specific app/lib |
| `package.json` | Root | Dependencies and shortcut scripts |
| `pnpm-workspace.yaml` | Root | Tells pnpm where to find packages |

## Common Commands Cheat Sheet

| Command | Description |
|---------|-------------|
| `nx serve backend` | Run the `serve` target for backend |
| `nx run-many -t test` | Run `test` target for all projects |
| `nx affected -t lint` | Lint only changed projects and their dependents |
| `nx graph` | Visualize the dependency graph |
## 6. Dependency Management (Where do packages go?)

In a monorepo with **pnpm workspaces**, you might see `node_modules` folders in multiple places. Here's why:

### The Two Types of `node_modules`
1.  **Root `node_modules`**: This is the "master" storage. pnpm tries to put as much as possible here to share between projects and save disk space.
2.  **App `node_modules`** (e.g., `apps/frontend/node_modules`): These are mostly **symlinks** pointing back to the root.

### Where to Install?

#### 1. Shared Tools (Root)
Tools used by everyone (Nx, Prettier, ESLint, TypeScript) go in the root.
```bash
# Install at root (-w flag)
npm install -D -w prettier
```

#### 2. App-Specific Libraries (App)
Libraries used only by one app (React, Axios, Tailwind) go in that app's `package.json`.
```bash
# Install for frontend
cd apps/frontend
npm install axios
```
**Note**: Even though you install it "in the app", pnpm might physically store the files in the root `node_modules` and just link them to your app. This is efficient!

### Python Dependencies
Python is different. We use a **single virtual environment** (`.venv`) at the root.
- **All** Python dependencies (backend, shared-libs, scripts) are installed in this one `.venv`.
- This avoids the "diamond dependency" problem and makes tooling simpler.

