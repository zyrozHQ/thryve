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

    init(onboardingStatusStore: OnboardingStatusStore) {
        self.onboardingStatusStore = onboardingStatusStore
    }

    /// Called once the Splash boot sequence finishes playing.
    func splashDidFinish() {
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
