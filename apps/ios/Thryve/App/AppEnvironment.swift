import Foundation

/// Composition root — builds `APIClient` and every concrete repository once
/// at launch. See docs/standards/ios.md's "Composition root" section.
@MainActor
final class AppEnvironment {
    let apiClient: APIClient
    let healthRepository: HealthRepository
    let profileRepository: ProfileRepository
    let healthMetricsRepository: HealthMetricsRepository
    let exerciseRepository: ExerciseRepository
    let habitRepository: HabitRepository
    let plannerRepository: PlannerRepository
    let workoutSessionRepository: WorkoutSessionRepository
    let onboardingStatusStore: OnboardingStatusStore
    let healthSyncSettingsStore: HealthSyncSettingsStore
    let notificationPermissionRepository: NotificationPermissionRepository

    init() {
        let client = APIClient.default
        apiClient = client
        healthRepository = APIHealthRepository(apiClient: client)
        profileRepository = APIProfileRepository(apiClient: client)
        healthMetricsRepository = HealthKitMetricsRepository()
        exerciseRepository = APIExerciseRepository(apiClient: client)
        habitRepository = APIHabitRepository(apiClient: client)
        plannerRepository = APIPlannerRepository(apiClient: client)
        workoutSessionRepository = APIWorkoutSessionRepository(apiClient: client)
        onboardingStatusStore = UserDefaultsOnboardingStatusStore()
        healthSyncSettingsStore = UserDefaultsHealthSyncSettingsStore()
        notificationPermissionRepository = UserNotificationsPermissionRepository()
    }

    /// One-off smoke test proving the app can reach the backend — Story
    /// 00-04's Criterion 4. Not a feature, just a launch-time debug-log check.
    ///
    /// `print()`, not `os.Logger` — see APIClient.send's comment on why:
    /// `devicectl --console` (used by `pnpm run ios:run`) only streams raw
    /// stdout/stderr, not the unified logging system `Logger` writes to.
    func performHealthCheckSmokeTest() async {
        do {
            let status = try await healthRepository.checkHealth()
            print("Health check OK — status: \(status.status), db: \(status.db)")
        } catch {
            print("Health check failed: \(String(describing: error))")
        }
    }
}
