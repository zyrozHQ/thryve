import XCTest
@testable import Thryve

/// Story 01-01's Testing Task: both launch-routing branches (first-launch vs.
/// returning-user) against the persisted flag — using a fake store rather
/// than real `UserDefaults` or the animated `SplashView`.
final class AppRootViewModelTests: XCTestCase {
    private final class FakeOnboardingStatusStore: OnboardingStatusStore {
        var hasCompletedOnboarding: Bool
        init(hasCompletedOnboarding: Bool) {
            self.hasCompletedOnboarding = hasCompletedOnboarding
        }
    }

    @MainActor
    func testFirstLaunchRoutesToOnboarding() {
        let store = FakeOnboardingStatusStore(hasCompletedOnboarding: false)
        let viewModel = AppRootViewModel(onboardingStatusStore: store)

        viewModel.splashDidFinish()

        XCTAssertEqual(viewModel.launchState, .onboarding)
    }

    @MainActor
    func testReturningLaunchRoutesStraightToMain() {
        let store = FakeOnboardingStatusStore(hasCompletedOnboarding: true)
        let viewModel = AppRootViewModel(onboardingStatusStore: store)

        viewModel.splashDidFinish()

        XCTAssertEqual(viewModel.launchState, .main)
    }

    @MainActor
    func testCompletingOnboardingPersistsFlagAndRoutesToMain() {
        let store = FakeOnboardingStatusStore(hasCompletedOnboarding: false)
        let viewModel = AppRootViewModel(onboardingStatusStore: store)

        viewModel.completeOnboarding()

        XCTAssertTrue(store.hasCompletedOnboarding)
        XCTAssertEqual(viewModel.launchState, .main)
    }

    @MainActor
    func testResetOnboardingRoutesBackToOnboarding() {
        let store = FakeOnboardingStatusStore(hasCompletedOnboarding: true)
        let viewModel = AppRootViewModel(onboardingStatusStore: store)
        viewModel.splashDidFinish()
        XCTAssertEqual(viewModel.launchState, .main)

        viewModel.resetOnboarding()

        XCTAssertEqual(viewModel.launchState, .onboarding)
    }
}
