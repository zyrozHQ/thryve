# iOS Architecture Standard

Generic MVVM reference for a native Swift + SwiftUI iOS client, regardless of which project it's applied to — talking to a REST backend (`docs/standards/api.md`). Project-specific facts — the app's actual name, package identifier, screens, and whether it has one at all — live in that project's `README.md`.

**Minimum deployment target: iOS 17** — required by the state-management choice below (the `@Observable` macro / Observation framework).

## Folder Structure

```
ios/
└── <AppName>/
    ├── <AppName>App.swift             # @main — builds AppEnvironment, injects into the root view
    ├── App/
    │   ├── AppEnvironment.swift        # composition root: builds APIClient + repositories once
    │   └── AppRootView.swift           # e.g. picks onboarding vs. main navigation based on launch state
    ├── Core/
    │   ├── Networking/
    │   │   ├── APIClient.swift         # URLSession + async/await
    │   │   ├── Endpoint.swift          # typed request definitions (path, method, body)
    │   │   ├── APIResponse.swift       # decodes the `{ data, meta }` success envelope
    │   │   └── APIError.swift          # decodes RFC 9457 `problem+json` into a typed Swift error
    │   ├── Theme/
    │   │   ├── Color+Theme.swift       # maps docs/spec/design-system.md tokens → Color, if this project has one
    │   │   ├── Font+Theme.swift
    │   │   └── Spacing.swift
    │   └── Navigation/
    │       └── AppRootNavigation.swift # top-level navigation (tab bar, stack, etc.)
    ├── Models/                         # Codable structs mirroring backend DTOs — data only
    │   └── <Resource>.swift
    ├── Data/
    │   └── Repositories/
    │       ├── <Resource>Repository.swift        # protocol
    │       └── API<Resource>Repository.swift      # concrete, wraps APIClient
    ├── Features/                       # one folder per screen/flow in this project's product spec
    │   └── <Feature>/
    │       ├── <Feature>View.swift
    │       └── <Feature>ViewModel.swift
    └── Components/                     # shared, reusable SwiftUI views (buttons, cards, badges)
└── <AppName>Tests/
    └── ViewModels/                     # one test file per ViewModel, fake repositories
```

## Architecture: MVVM

```
View (SwiftUI) → ViewModel (@Observable, @MainActor) → Repository (protocol) → APIClient → Backend
                                    ↓
                                  Model (Codable structs)
```

### View
- A `struct` conforming to `View`. Declarative only — no networking, no business logic, no direct repository access.
- Owns its ViewModel via `@State private var viewModel = FeatureViewModel(...)` (an `@Observable` class held in `@State` is the current recommended ownership pattern — no `@StateObject`/`ObservableObject` needed).
- Reads ViewModel properties directly in the view body; SwiftUI's Observation framework tracks per-property access for fine-grained re-renders — no manual `@Published` bookkeeping.
- Passes user intents to the ViewModel as plain method calls (`viewModel.performAction()`), typically wrapped in `.task { }` or a `Task { }` for async calls.

### ViewModel
- `@Observable @MainActor final class FeatureViewModel` — plain `var` properties for view state (`isLoading`, `errorMessage`, `items`), no `@Published`.
- Constructor-injected with the repository protocol(s) it needs — never the concrete `API*Repository` type, so a fake can be substituted in tests.
- Exposes `async` intent methods (`func load() async`, `func update(_ id: String) async`) that call the repository and update its own properties; the View only ever reads updated state, never gets data returned to it directly.
- Kept UIKit/SwiftUI-agnostic beyond simple types where practical, so it stays easy to unit test.

### Model
- Plain `Codable` (usually `struct`) types mirroring backend response DTOs (`docs/standards/api.md`) — field names matched via `CodingKeys` where the API's JSON casing differs from Swift's `camelCase` convention.
- Computed properties limited to pure formatting/derivation — no I/O, no side effects.

### Repository
- One `protocol` per resource declaring `async throws` methods.
- One concrete `API<Resource>Repository` implementation per protocol, injected with `APIClient`.
- This is the seam for testing: ViewModel tests inject an in-memory fake conforming to the protocol instead of hitting the network.

### Composition root
- An `AppEnvironment`-style type builds `APIClient` and every concrete repository once at launch and hands them to the views/ViewModels that need them (initializer injection, or `.environment()` for values shared broadly).
- No service locator, no global mutable singletons.

## Networking

- `URLSession` + Swift Concurrency (`async`/`await`) — no third-party HTTP library needed for a plain REST API.
- `APIClient` builds requests from `Endpoint` values (path, method, `Encodable` body) and decodes responses with `JSONDecoder`.
- Success responses decode through `APIResponse<T>` (the `{ data, meta }` envelope from `docs/standards/api.md`).
- Error responses (RFC 9457 `application/problem+json`) decode into a typed `APIError` (`type`, `title`, `status`, `detail`, `instance`, plus a validation-errors field for 4xx) that ViewModels can branch on to show the right message.

## Caching

Default to no persistence layer:
- No SwiftData/Core Data by default — don't build one speculatively.
- `URLCache` (via the default `URLSession` configuration) is enough for image caching.
- A repository may hold a short-lived in-memory cache for the current app session where it clearly avoids redundant calls.
- Add real on-disk persistence only when a specific requirement demands surviving a relaunch offline — a deliberate decision when it comes up, not a default. (Check `README.md`'s Tech Stack for this project's offline/caching stance.)

## Naming Conventions

- `<Feature>View.swift` / `<Feature>ViewModel.swift`, one feature folder per screen/flow
- Shared, cross-feature UI in `Components/`
- Types `PascalCase`; properties/methods `camelCase`; boolean properties prefixed `is`/`has`
- One `protocol` + one concrete implementation per repository, named `<Resource>Repository` / `API<Resource>Repository`

## Testing

- **XCTest** (or **Swift Testing**, either is acceptable — pick one per project and stay consistent) for ViewModel unit tests: inject a fake repository conforming to the relevant protocol, assert on the ViewModel's state after calling an intent method.
- UI test framework: decide per project once there's a build to test against.

## Tech Stack Summary

| Concern | Choice |
|---|---|
| Language | Swift |
| UI | SwiftUI |
| Architecture | MVVM |
| State/observation | `@Observable` macro (Observation framework) |
| Concurrency | Swift Concurrency (`async`/`await`) |
| Networking | `URLSession`, no third-party library |
| Serialization | `Codable` |
| DI | Constructor injection via a composition root — no DI framework |
| Persistence | None by default — light in-memory caching + `URLCache` only |
| Min deployment target | iOS 17 |
