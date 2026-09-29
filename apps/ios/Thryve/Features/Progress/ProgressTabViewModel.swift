import Foundation

/// Every screen Settings pushes. Internal (not private to the view) so
/// Settings' rows can be plain data the tests can check — same approach as
/// `AppTab`. `ProgressTabView`'s `navigationDestination` switches over this
/// exhaustively, so a route with no destination screen won't compile.
enum SettingsRoute: Hashable {
    case planner
    case workoutLedger
    case editPhysicalBaseline
    case notifications
    /// Story 11-01.
    case weightLog
}

struct SettingsRow: Hashable {
    let title: String
    let route: SettingsRoute
}

/// Named `ProgressTab*` (not `Progress*`) to avoid shadowing SwiftUI's own
/// built-in `ProgressView` (the spinner).
@Observable
@MainActor
final class ProgressTabViewModel {
    // Story 09-01 / docs/spec/spec.md#10 — this screen's own title is
    // "Settings" (renamed from "Performance & Settings" once the
    // never-designed Performance section was dropped); the bottom-nav tab
    // itself stays labeled "Progress", unaffected — this is just the
    // screen's own header text.
    let title = "Settings"

    /// Story 09-03 — `docs/spec/idea.md`'s Account section: a single
    /// Notifications nav row.
    let accountRows = [SettingsRow(title: "Notifications", route: .notifications)]

    private let userDefaults: UserDefaults
    private let onClearCache: () -> Void

    private(set) var didClearCache = false

    /// `userDefaults` defaults to `.standard` (real usage) but is injectable
    /// so tests can point it at an isolated suite instead of touching real
    /// app state.
    init(userDefaults: UserDefaults = .standard, onClearCache: @escaping () -> Void) {
        self.userDefaults = userDefaults
        self.onClearCache = onClearCache
    }

    /// Dev/QA utility ("Clear Cache" on the Progress tab) — wipes every key
    /// this app has ever written to `UserDefaults` (currently just the
    /// onboarding-completed flag; automatically covers any future keys too)
    /// and calls back so the caller can re-route (see
    /// `AppRootViewModel.resetOnboarding()`) without needing an app
    /// relaunch.
    ///
    /// This can't touch OS-level permissions (HealthKit included) — iOS
    /// deliberately gives apps no API to revoke a permission they've
    /// already been granted; only the user can do that, via Settings, which
    /// is why the Progress screen also offers a direct link there.
    func clearCache() {
        for key in userDefaults.dictionaryRepresentation().keys {
            userDefaults.removeObject(forKey: key)
        }
        didClearCache = true
        onClearCache()
    }
}
