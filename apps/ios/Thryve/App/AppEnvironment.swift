import Foundation
import UserNotifications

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
    let habitReminderScheduler: HabitReminderScheduler
    let habitReminderSync: HabitReminderSync
    let cameraPermissionRepository: CameraPermissionRepository
    let weightLogRepository: WeightLogRepository
    let habitSweepRepository: HabitSweepRepository
    let datedPlanRepository: DatedPlanRepository
    /// Story 18-04 — the Diet tab.
    let dietRepository: DietRepository
    let mealReminderScheduler: MealReminderScheduler
    let mealReminderSettingsStore: MealReminderSettingsStore
    let foodParser: FoodParser
    /// Story 19-03 — the weight goal and its weigh-in reminder.
    let goalServices: GoalServices
    private let foregroundNotificationPresenter = ForegroundNotificationPresenter()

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
        habitReminderScheduler = LocalHabitReminderScheduler(notificationPermissionRepository: notificationPermissionRepository)
        habitReminderSync = HabitReminderSync(habitRepository: habitRepository, reminderScheduler: habitReminderScheduler)
        cameraPermissionRepository = AVCameraPermissionRepository()
        weightLogRepository = APIWeightLogRepository(apiClient: client)
        habitSweepRepository = APIHabitSweepRepository(apiClient: client)
        datedPlanRepository = APIDatedPlanRepository(apiClient: client)
        dietRepository = APIDietRepository(apiClient: client)
        mealReminderScheduler = LocalMealReminderScheduler(notificationPermissionRepository: notificationPermissionRepository)
        mealReminderSettingsStore = UserDefaultsMealReminderSettingsStore()
        foodParser = OnDeviceFoodParser()
        goalServices = GoalServices(
            goalRepository: APIGoalRepository(apiClient: client),
            weighInReminders: LocalWeighInReminderScheduler(notificationPermissionRepository: notificationPermissionRepository),
            weighInSettings: UserDefaultsWeighInReminderSettingsStore()
        )
        // `delegate` is weak — this environment lives for the whole app, so
        // it keeps the presenter alive.
        UNUserNotificationCenter.current().delegate = foregroundNotificationPresenter
    }

    /// One-off smoke test proving the app can reach the backend — Story
    /// 00-04's Criterion 4. Not a feature, just a launch-time debug-log check.
    ///
    /// `debugLog()`, not `os.Logger` — see APIClient.send's comment on why:
    /// `devicectl --console` (used by `pnpm run ios:run`) only streams raw
    /// stdout/stderr, not the unified logging system `Logger` writes to.
    func performHealthCheckSmokeTest() async {
        do {
            let status = try await healthRepository.checkHealth()
            debugLog("Health check OK — status: \(status.status), db: \(status.db)")
        } catch {
            debugLog("Health check failed: \(String(describing: error))")
        }
    }
}
