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

    // MARK: - Catch-up habit sweep on the splash screen

    /// A sweep call that takes `delay`, then succeeds or throws.
    private final class FakeHabitSweepRepository: HabitSweepRepository {
        let delay: Duration
        let shouldThrow: Bool
        private(set) var callCount = 0

        init(delay: Duration = .zero, shouldThrow: Bool = false) {
            self.delay = delay
            self.shouldThrow = shouldThrow
        }

        func sweep() async throws -> [String] {
            callCount += 1
            try await Task.sleep(for: delay)
            if shouldThrow { throw APIClientError.invalidResponse }
            return ["2026-09-28"]
        }
    }

    @MainActor
    private func waitUntilRouted(_ viewModel: AppRootViewModel, within seconds: Double = 2) async {
        let deadline = Date().addingTimeInterval(seconds)
        while viewModel.launchState == .splash, Date() < deadline {
            try? await Task.sleep(for: .milliseconds(20))
        }
    }

    @MainActor
    func testLaunchStartsTheCatchUpSweep() async {
        let sweep = FakeHabitSweepRepository()
        let viewModel = AppRootViewModel(onboardingStatusStore: FakeOnboardingStatusStore(hasCompletedOnboarding: true), habitSweepRepository: sweep)

        viewModel.beginLaunchSweep()
        viewModel.splashDidFinish()
        await waitUntilRouted(viewModel)

        XCTAssertEqual(sweep.callCount, 1)
        XCTAssertEqual(viewModel.launchState, .main)
    }

    // The app waits on the splash for a slow (e.g. cold-starting) server.
    @MainActor
    func testStaysOnTheSplashUntilTheSweepFinishes() async {
        let sweep = FakeHabitSweepRepository(delay: .milliseconds(300))
        let viewModel = AppRootViewModel(onboardingStatusStore: FakeOnboardingStatusStore(hasCompletedOnboarding: true), habitSweepRepository: sweep)
        viewModel.beginLaunchSweep()

        viewModel.splashDidFinish()
        XCTAssertEqual(viewModel.launchState, .splash)

        await waitUntilRouted(viewModel)
        XCTAssertEqual(viewModel.launchState, .main)
    }

    // A fast sweep never cuts the splash animation short.
    @MainActor
    func testAFinishedSweepStillWaitsForTheSplashAnimation() async {
        let viewModel = AppRootViewModel(onboardingStatusStore: FakeOnboardingStatusStore(hasCompletedOnboarding: true), habitSweepRepository: FakeHabitSweepRepository())
        viewModel.beginLaunchSweep()
        try? await Task.sleep(for: .milliseconds(100))

        XCTAssertEqual(viewModel.launchState, .splash)

        viewModel.splashDidFinish()
        XCTAssertEqual(viewModel.launchState, .main)
    }

    // No internet / server down: never stuck on the splash.
    @MainActor
    func testAFailedSweepStillOpensTheApp() async {
        let viewModel = AppRootViewModel(onboardingStatusStore: FakeOnboardingStatusStore(hasCompletedOnboarding: false), habitSweepRepository: FakeHabitSweepRepository(shouldThrow: true))
        viewModel.beginLaunchSweep()

        viewModel.splashDidFinish()
        await waitUntilRouted(viewModel)

        XCTAssertEqual(viewModel.launchState, .onboarding)
    }

    @MainActor
    func testASweepThatHangsIsAbandonedAfterTheTimeout() async {
        let viewModel = AppRootViewModel(
            onboardingStatusStore: FakeOnboardingStatusStore(hasCompletedOnboarding: true),
            habitSweepRepository: FakeHabitSweepRepository(delay: .seconds(30)),
            sweepTimeout: .milliseconds(200)
        )
        viewModel.beginLaunchSweep()

        viewModel.splashDidFinish()
        await waitUntilRouted(viewModel, within: 2)

        XCTAssertEqual(viewModel.launchState, .main)
    }
}
