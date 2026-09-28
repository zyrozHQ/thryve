import XCTest
@testable import Thryve

/// The Progress tab's "Clear Cache" dev/QA utility — not part of the formal
/// story plan (Epic 08/09 haven't built the real Progress/Settings screen
/// yet), added ad hoc to make manual onboarding/permission re-testing
/// possible without uninstalling the app.
final class ProgressTabViewModelTests: XCTestCase {
    @MainActor
    func testClearCacheWipesEveryStoredDefaultAndNotifiesCaller() {
        let suiteName = "ProgressTabViewModelTests.\(UUID().uuidString)"
        let defaults = UserDefaults(suiteName: suiteName)!
        defer { defaults.removePersistentDomain(forName: suiteName) }
        defaults.set(true, forKey: "hasCompletedOnboarding")
        defaults.set("something", forKey: "someOtherFutureKey")

        var onClearCacheCalled = false
        let viewModel = ProgressTabViewModel(userDefaults: defaults, onClearCache: { onClearCacheCalled = true })

        viewModel.clearCache()

        XCTAssertTrue(viewModel.didClearCache)
        XCTAssertTrue(onClearCacheCalled)
        XCTAssertNil(defaults.object(forKey: "hasCompletedOnboarding"))
        XCTAssertNil(defaults.object(forKey: "someOtherFutureKey"))
    }

    // Story 09-03's Testing Task — the navigation wiring. Settings' rows are
    // plain data (same approach as `AppTab`), so this checks the Account
    // section's one row leads to the Notifications screen; the view's
    // `navigationDestination` switch over `SettingsRoute` is exhaustive, so
    // a route with no destination screen wouldn't compile.
    @MainActor
    func testAccountSectionHasANotificationsRowLeadingToTheNotificationsScreen() {
        let viewModel = ProgressTabViewModel(onClearCache: {})

        XCTAssertEqual(viewModel.accountRows.map(\.title), ["Notifications"])
        XCTAssertEqual(viewModel.accountRows.first?.route, .notifications)
    }
}
