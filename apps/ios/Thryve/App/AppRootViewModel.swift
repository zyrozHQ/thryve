import Foundation

/// Which top-level screen `AppRootView` shows.
enum AppLaunchState: Equatable {
    case splash
    case onboarding
    case main
}

/// Owns the Splash → Onboarding vs. Splash → Main routing decision — kept
/// separate from `AppRootView` so it's unit-testable without driving the
/// actual animated `SplashView` (see Story 01-01's Testing Task).
@Observable
@MainActor
final class AppRootViewModel {
    private(set) var launchState: AppLaunchState = .splash

    private let onboardingStatusStore: OnboardingStatusStore
    private let habitSweepRepository: HabitSweepRepository?
    private let sweepTimeout: Duration

    private var isSplashFinished = false
    /// `true` until a sweep is started — so with no sweep (tests, previews)
    /// the splash routes as soon as its animation ends.
    private var isSweepFinished = true
    private var sweepTask: Task<Void, Never>?

    /// `habitSweepRepository`: the catch-up habit sweep run during the
    /// splash (see `beginLaunchSweep`). `sweepTimeout` caps how long the
    /// app waits for it — generous enough for a sleeping server's cold start.
    init(onboardingStatusStore: OnboardingStatusStore, habitSweepRepository: HabitSweepRepository? = nil, sweepTimeout: Duration = .seconds(20)) {
        self.onboardingStatusStore = onboardingStatusStore
        self.habitSweepRepository = habitSweepRepository
        self.sweepTimeout = sweepTimeout
    }

    /// Starts the backend's catch-up habit sweep while the splash plays. It
    /// also wakes a sleeping server, so its cold start happens behind the
    /// splash rather than on the Dashboard. Succeeds, fails or times out —
    /// the app opens either way; a failed sweep is simply caught up on the
    /// next launch.
    func beginLaunchSweep() {
        guard let habitSweepRepository, sweepTask == nil else { return }
        isSweepFinished = false
        let timeout = sweepTimeout
        sweepTask = Task { [weak self] in
            await withTaskGroup(of: Void.self) { group in
                group.addTask {
                    do {
                        let swept = try await habitSweepRepository.sweep()
                        debugLog("[HabitSweep] Swept \(swept.count) day(s)")
                    } catch {
                        debugLog("[HabitSweep] Failed — opening the app anyway: \(error)")
                    }
                }
                group.addTask {
                    try? await Task.sleep(for: timeout)
                }
                await group.next()
                group.cancelAll()
            }
            self?.isSweepFinished = true
            self?.routeIfReady()
        }
    }

    /// Called once the Splash boot sequence finishes playing. Routes now if
    /// the launch sweep is done, otherwise as soon as it is.
    func splashDidFinish() {
        isSplashFinished = true
        routeIfReady()
    }

    private func routeIfReady() {
        guard launchState == .splash, isSplashFinished, isSweepFinished else { return }
        launchState = onboardingStatusStore.hasCompletedOnboarding ? .main : .onboarding
    }

    /// Called when onboarding finishes — persists the flag so it isn't
    /// re-triggered by a later relaunch (Criterion 4), then routes to Main.
    ///
    /// Story 01-02/01-03 build onboarding's real content and will call this
    /// at the end of that flow instead of the placeholder screen calling it.
    func completeOnboarding() {
        onboardingStatusStore.hasCompletedOnboarding = true
        launchState = .main
    }

    /// Dev/QA utility (Progress tab's "Clear Cache") — routes straight back
    /// to onboarding without needing an app relaunch. The actual
    /// `UserDefaults` wipe (including the onboarding-completed flag this
    /// routing decision depends on) happens in
    /// `ProgressTabViewModel.clearCache()`; this only updates in-memory
    /// routing state to match what's now on disk.
    func resetOnboarding() {
        launchState = .onboarding
    }
}
