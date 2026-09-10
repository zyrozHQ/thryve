# Testing Standard (TDD)

Generic red-green-refactor cycle and testing conventions — reusable regardless of language, framework, or platform. This is the process; each platform's own standard (`docs/standards/backend.md`, `frontend.md`, `ios.md`, `android.md`) and the project's `AGENTS.md` "Tech Stack Gotchas" section supply the concrete test framework, file locations, and commands that instantiate it. No project-specific content belongs here.

## The TDD Cycle (mandatory for every new unit of behavior)

This is the generic form of the numbered cycle in `AGENTS.md`'s Development Workflow — that section is this cycle instantiated for one project's current stack.

0. **Read the spec** — the relevant section of the product/feature spec for the behavior being built. Don't guess at undocumented behavior.
1. **Check for prior work** — confirm there's no existing workflow log or in-progress branch for this step; resume in place if one exists, start fresh otherwise.
2. **Red** — write a failing test first, at the appropriate level (unit/integration/e2e) for the behavior.
3. **Confirm red** — run it and see it fail for the *expected* reason (missing implementation), not a typo or broken setup.
4. **Green** — implement the minimum code to pass. Resist adding untested behavior.
5. **Refactor** — clean up implementation and test code while staying green. Structure, don't skip.
6. **Run the full suite** — a newly-green unit test doesn't rule out regressions elsewhere.
7. **Get confirmation** — human sign-off that the behavior is actually correct, not just that tests pass. Tests can be green and still miss the point.
8. **Log the step** — record what changed, where, and what's left (this project's convention: `docs/workflow/<step-id>-*.md`).
9. **Update progress tracking** — whatever this project uses to track build progress (this project: `docs/plan/todo.md`, plus the individual story file under `docs/plan/stories/`).
10. **Commit only when asked** — never commit with a red suite; message states the test count.

Never skip steps. Never commit before the full suite is green.

## Test Pyramid

Shape is universal; exact ratios and tooling per project.

```
        E2E (fewest, slowest, highest confidence)
     ───────────────────────
    Integration (some)
 ───────────────────────────────
Unit (most — fast, isolated, cheap to run)
```

## Test Categories

Include only what the project's actual risk profile calls for — don't cargo-cult a category that doesn't map to a real risk for this project:

- **Unit** — a single function/class/component in isolation, collaborators mocked or faked
- **Integration** — a small number of real collaborators wired together (e.g. service + real database)
- **End-to-end** — a full user-facing flow through the real (or near-real) system
- **Contract** (optional) — a boundary between two independently-deployed services agrees on shape
- **Performance / load** (optional) — only where the project has a stated latency/throughput requirement
- **Security** (optional) — only where the project has an actual attack surface (auth, public network exposure, untrusted input)

## Generic Conventions (parametrize per stack)

- One test file per unit under test — colocated or in a parallel test tree, whichever this stack's ecosystem conventionally does.
- Naming: a unit-test suffix (e.g. `.spec.<ext>`, `_test.<ext>`) and a distinct end-to-end suffix (e.g. `.e2e-spec.<ext>`) — see the concrete platform standard for the exact pattern.
- Arrange-Act-Assert (or Given-When-Then) structure inside every test body.
- One behavior asserted per test where practical — a test name should describe that one behavior.

## Test Independence & Determinism

- No shared mutable state between tests; no reliance on execution order.
- Clean up any state a test owns (DB rows, files, mocks, timers) after itself.
- No `sleep()`-based timing — wait on an explicit signal or condition instead.
- Mock only true external boundaries (network, clock, filesystem, third-party APIs) — not your own collaborators, unless deliberately isolating a unit.
- A test that's flaky gets fixed or deleted, never retried into permanence.

## Test Data

- Prefer factories/builders over literal data duplicated across many tests.
- Data should be realistic but minimal — only what the assertion actually needs.
- Isolate test data per test/run; nothing should leak into the next test or the next run.

## Anti-Patterns to Avoid

- Testing implementation details instead of observable behavior/contract.
- Brittle assertions tied to internals that change on any refactor.
- Tests with no real assertion (they pass no matter what the code does).
- Overly complex setup/teardown that obscures what's actually being tested.
- Skipping a step in the TDD cycle, or committing with a red suite.

## Per-Stack Instantiation

Each platform's own standard should state, concretely:

- Primary test framework/runner
- Unit test file location and naming pattern
- Integration/e2e test file location and naming pattern
- The exact command to run each (unit, integration/e2e, full suite)

`AGENTS.md`'s "Tech Stack Gotchas" section is the current example of this for the project's backend stack; add the equivalent for any other platform (iOS, Android, web frontend) as it starts following this cycle.
