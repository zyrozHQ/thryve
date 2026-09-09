# Android Architecture Standard

Generic MVVM + unidirectional-data-flow reference for a native Kotlin + Jetpack Compose Android client, regardless of which project it's applied to — talking to a REST backend (`docs/standards/api.md`). This is Google's officially recommended Android app architecture. Project-specific facts — the app's actual name, package identifier, screens, and whether it has one at all — live in that project's `README.md`.

## Folder Structure

```
android/
└── app/src/main/java/<package>/
    ├── <AppName>App.kt              # @HiltAndroidApp Application class
    ├── MainActivity.kt               # single Activity, hosts the Compose NavHost
    ├── di/
    │   ├── NetworkModule.kt          # Retrofit / OkHttp / kotlinx.serialization providers
    │   └── RepositoryModule.kt       # @Binds repository interfaces → implementations
    ├── core/
    │   ├── network/
    │   │   ├── ApiService.kt         # Retrofit interface — one function per endpoint
    │   │   ├── ApiEnvelope.kt        # `{ data, meta }` success envelope
    │   │   ├── ProblemDetail.kt      # RFC 9457 error body model
    │   │   └── ApiResult.kt          # sealed Result<T> wrapper (Success / Error) repositories return
    │   ├── theme/
    │   │   ├── Color.kt              # mapped from docs/spec/design-system.md tokens, if this project has one
    │   │   ├── Type.kt
    │   │   └── Theme.kt              # MaterialTheme wrapper
    │   └── navigation/
    │       ├── AppNavHost.kt
    │       └── AppDestinations.kt
    ├── data/
    │   ├── model/                    # kotlinx.serialization data classes mirroring backend DTOs
    │   │   └── <Resource>.kt
    │   └── repository/
    │       ├── <Resource>Repository.kt        # interface
    │       └── <Resource>RepositoryImpl.kt
    └── feature/                      # one package per screen/flow in this project's product spec
        └── <feature>/
            ├── <Feature>Screen.kt
            ├── <Feature>ViewModel.kt
            └── <Feature>UiState.kt
```

Tests: `app/src/test/java/...` mirrors `feature/` for ViewModel unit tests; `app/src/androidTest/java/...` for Compose UI tests.

## Architecture: MVVM + Unidirectional Data Flow

```
Composable (UI) → ViewModel (StateFlow<UiState>) → Repository (interface) → ApiService → Backend
                          ↑ events / intents ┘              ↓
                                                        data models
```

### UI (Composable functions)
- Stateless where possible: receives a `<Feature>UiState` plus event lambdas as parameters, renders it, and forwards user actions back up — no direct business logic inlined into the composable beyond `viewModel.onEvent(...)` calls.
- Collects state via `val uiState by viewModel.uiState.collectAsStateWithLifecycle()`.
- `<Feature>Screen` composables own the `ViewModel` (via `hiltViewModel()`); nested composables stay stateless and take plain parameters — keep the ViewModel reference at the screen level, not threaded through every child.

### ViewModel
- `@HiltViewModel class FeatureViewModel @Inject constructor(private val repository: FeatureRepository) : ViewModel()`.
- Exposes a single `StateFlow<FeatureUiState>` (backed by a `MutableStateFlow`, `SharingStarted.WhileSubscribed(5_000)` if derived from a repository `Flow`) — one state object per screen, not scattered individual flows.
- `FeatureUiState` is a plain data class (`isLoading: Boolean`, `error: String?`, plus the screen's data) — use a sealed interface instead only when the states are truly mutually exclusive and a `when` needs to be exhaustive.
- Public functions for user intents launch coroutines in `viewModelScope` and update the state; the UI never calls the repository directly.

### Repository
- One `interface` per resource exposing `suspend fun`/`Flow` methods returning domain models or `ApiResult<T>`.
- One `Impl` class per interface, injected with `ApiService`, bound to its interface in `RepositoryModule` via `@Binds`.
- This is the seam for testing: ViewModel tests inject a fake `Repository` instead of hitting the network.

### Data layer
- `ApiService` — a Retrofit interface, one suspend function per backend endpoint, request/response types from `data/model/`.
- `ApiResult<T>` — a small sealed wrapper (`Success(data: T)` / `Error(problem: ProblemDetail)`) so repositories translate RFC 9457 responses into something ViewModels can pattern-match on, rather than throwing raw HTTP exceptions into UI code.

### DI: Hilt
- `@HiltAndroidApp` on the `Application` class.
- `NetworkModule` (`@Module @InstallIn(SingletonComponent::class)`) provides the `OkHttpClient`, `Retrofit` instance, and `ApiService`.
- `RepositoryModule` binds each repository interface to its implementation.
- ViewModels declare `@HiltViewModel` + `@Inject constructor(...)` — no manual factories.

## Networking

- **Retrofit** + **OkHttp** + **kotlinx.serialization** (via `retrofit2-kotlinx-serialization-converter`) — the standard, well-trodden Android REST stack for a plain REST API with no special transport requirements.
- Success responses decode through `ApiEnvelope<T>` (the `{ data, meta }` shape from `docs/standards/api.md`).
- Error responses (`application/problem+json`, RFC 9457) decode into `ProblemDetail` (`type`, `title`, `status`, `detail`, `instance`) inside `ApiResult.Error`, so a repository failure always carries a structured reason instead of a bare exception.

## Caching

Default to no persistence layer:
- No Room database by default — don't build one speculatively.
- OkHttp's default HTTP cache is enough for image caching.
- `StateFlow` + `SharingStarted.WhileSubscribed(...)` gives cheap in-memory caching for the lifetime of a screen's subscribers — that's the default, not a persisted store.
- Add Room/DataStore only when a specific requirement demands surviving a process death or offline use — a deliberate decision when it comes up, not a default. (Check `README.md`'s Tech Stack for this project's offline/caching stance.)

## Naming Conventions

- `<Feature>Screen.kt` / `<Feature>ViewModel.kt` / `<Feature>UiState.kt`, one `feature/<name>/` package per screen/flow
- Package-by-feature inside `feature/`, package-by-layer for shared code (`core/`, `data/`)
- Classes `PascalCase`; functions/properties `camelCase`; boolean properties prefixed `is`/`has`
- One `interface` + one `Impl` per repository, named `<Resource>Repository` / `<Resource>RepositoryImpl`

## Testing

- **JUnit** + **MockK** (fakes/mocks for repository interfaces) + **Turbine** (asserting `StateFlow`/`Flow` emissions) for ViewModel unit tests.
- Compose UI testing (`androidx.compose.ui.test`): decide per project once there's a build to test against.

## Tech Stack Summary

| Concern | Choice |
|---|---|
| Language | Kotlin |
| UI | Jetpack Compose |
| Architecture | MVVM + unidirectional data flow |
| State | `StateFlow<UiState>` per screen |
| Concurrency | Kotlin Coroutines |
| Networking | Retrofit + OkHttp |
| Serialization | kotlinx.serialization |
| DI | Hilt |
| Persistence | None by default — light in-memory (`StateFlow`) + OkHttp HTTP cache only |
