import SwiftUI

/// Picks Splash → Onboarding vs. Splash → Main based on launch state — the
/// actual routing decision lives in `AppRootViewModel` (unit-testable
/// independent of the animated `SplashView`).
struct AppRootView: View {
    let appEnvironment: AppEnvironment
    @State private var viewModel: AppRootViewModel

    init(appEnvironment: AppEnvironment) {
        self.appEnvironment = appEnvironment
        _viewModel = State(initialValue: AppRootViewModel(onboardingStatusStore: appEnvironment.onboardingStatusStore, habitSweepRepository: appEnvironment.habitSweepRepository))
    }

    var body: some View {
        Group {
            switch viewModel.launchState {
            case .splash:
                SplashView(onFinished: viewModel.splashDidFinish)
                    // Catch-up habit sweep, run behind the splash (it also
                    // wakes a sleeping server) — see AppRootViewModel.
                    .onAppear { viewModel.beginLaunchSweep() }
            case .onboarding:
                OnboardingFlowView(
                    profileRepository: appEnvironment.profileRepository,
                    healthMetricsRepository: appEnvironment.healthMetricsRepository,
                    healthSyncSettingsStore: appEnvironment.healthSyncSettingsStore,
                    onFinished: viewModel.completeOnboarding
                )
            case .main:
                AppRootNavigation(
                    onClearCache: viewModel.resetOnboarding,
                    healthMetricsRepository: appEnvironment.healthMetricsRepository,
                    exerciseRepository: appEnvironment.exerciseRepository,
                    habitRepository: appEnvironment.habitRepository,
                    plannerRepository: appEnvironment.plannerRepository,
                    workoutSessionRepository: appEnvironment.workoutSessionRepository,
                    profileRepository: appEnvironment.profileRepository,
                    healthSyncSettingsStore: appEnvironment.healthSyncSettingsStore,
                    notificationPermissionRepository: appEnvironment.notificationPermissionRepository,
                    habitReminderScheduler: appEnvironment.habitReminderScheduler,
                    weightLogRepository: appEnvironment.weightLogRepository,
                    cameraPermissionRepository: appEnvironment.cameraPermissionRepository,
                    datedPlanRepository: appEnvironment.datedPlanRepository,
                    dietRepository: appEnvironment.dietRepository,
                    mealReminderScheduler: appEnvironment.mealReminderScheduler,
                    mealReminderSettingsStore: appEnvironment.mealReminderSettingsStore,
                    foodParser: appEnvironment.foodParser,
                    goalServices: appEnvironment.goalServices
                )
            }
        }
        .task {
            // Launch-time connectivity check that only logs — Debug only.
            #if DEBUG
            await appEnvironment.performHealthCheckSmokeTest()
            #endif
            // Story 10-01, Criterion 4 — rebuild local reminders from the
            // server's habit list on every launch.
            await appEnvironment.habitReminderSync.resync()
        }
    }
}
