import SwiftUI

/// Top-level navigation: the 5-tab bottom bar (Diet added in Story 18-04). Workout is first, so it's the
/// active/default tab on launch (Criterion 2).
struct AppRootNavigation: View {
    /// Threaded down to the Progress tab's "Clear Cache" utility — see
    /// `AppRootViewModel.resetOnboarding()`.
    let onClearCache: () -> Void
    /// Threaded down to the Workout tab's testing-only Apple Health values
    /// display — see `WorkoutViewModel`'s doc comment.
    let healthMetricsRepository: HealthMetricsRepository
    /// Threaded down to the Library tab (Story 02-02).
    let exerciseRepository: ExerciseRepository
    /// Threaded down to the Habits tab (Story 03-01) and the Workout tab's
    /// Daily Habits preview (Story 04-01).
    let habitRepository: HabitRepository
    /// Threaded down to the Progress tab's Exercise Planner row (Story 05-01).
    let plannerRepository: PlannerRepository
    /// Threaded down to the Workout tab's Current Workout CTA card and
    /// Today's Exercise List (Stories 06-01/06-02).
    let workoutSessionRepository: WorkoutSessionRepository
    /// Threaded down to the Progress tab's Profile card (Story 09-01).
    let profileRepository: ProfileRepository
    /// Story 09-02 — shared by the Workout tab's HealthKit widgets and the
    /// Progress tab's Data & Sync toggle (the same flag onboarding sets).
    let healthSyncSettingsStore: HealthSyncSettingsStore
    /// Threaded down to the Progress tab's Notifications screen (Story 09-03).
    let notificationPermissionRepository: NotificationPermissionRepository
    /// Threaded down to the Habits tab's Edit Existing form (Story 10-01).
    let habitReminderScheduler: HabitReminderScheduler
    /// Threaded down to the Progress tab's Weight Log (Story 11-01).
    let weightLogRepository: WeightLogRepository
    /// Threaded down to Today's Exercise List's Selfie action (Story 06-04).
    let cameraPermissionRepository: CameraPermissionRepository
    /// Threaded down to the Dashboard and Today's list (Story 17-02).
    let datedPlanRepository: DatedPlanRepository
    /// Story 18-04 — the Diet tab.
    let dietRepository: DietRepository
    let mealReminderScheduler: MealReminderScheduler
    let mealReminderSettingsStore: MealReminderSettingsStore
    /// Story 18-05 — the on-device model that reads "what did you eat".
    let foodParser: FoodParser
    /// Story 19-03.
    let goalServices: GoalServices

    /// Story 04-01, Criterion 4: the Dashboard's zero-due-habits empty
    /// state is a tappable link to the Habits tab — this is what makes
    /// that an actual navigation rather than a dead end.
    @State private var selectedTab: AppTab = .workout

    var body: some View {
        TabView(selection: $selectedTab) {
            ForEach(AppTab.allCases, id: \.self) { tab in
                tabContent(for: tab)
                    .tabItem { Label(tab.title, systemImage: tab.systemImage) }
                    .tag(tab)
            }
        }
        .tint(Color.thryveAccent)
    }

    @ViewBuilder
    private func tabContent(for tab: AppTab) -> some View {
        switch tab {
        case .workout:
            WorkoutView(
                healthMetricsRepository: healthMetricsRepository,
                habitRepository: habitRepository,
                workoutSessionRepository: workoutSessionRepository,
                exerciseRepository: exerciseRepository,
                healthSyncSettingsStore: healthSyncSettingsStore,
                cameraPermissionRepository: cameraPermissionRepository,
                weightLogRepository: weightLogRepository,
                goalServices: goalServices,
                datedPlanRepository: datedPlanRepository,
                onNavigateToHabits: { selectedTab = .habits }
            )
        case .habits:
            HabitsView(
                habitRepository: habitRepository,
                reminderScheduler: habitReminderScheduler,
                notificationPermissionRepository: notificationPermissionRepository
            )
        case .diet:
            DietView(
                dietRepository: dietRepository,
                reminderScheduler: mealReminderScheduler,
                reminderSettings: mealReminderSettingsStore,
                foodParser: foodParser
            )
        // `LibraryView` no longer owns its own `NavigationStack` (Story
        // 05-02) — it's provided here so the tab root still gets one, while
        // the Planner's own push of `LibraryView` reuses its stack instead.
        case .library: NavigationStack { LibraryView(exerciseRepository: exerciseRepository) }
        case .progress:
            ProgressTabView(
                onClearCache: onClearCache,
                plannerRepository: plannerRepository,
                exerciseRepository: exerciseRepository,
                workoutSessionRepository: workoutSessionRepository,
                profileRepository: profileRepository,
                healthMetricsRepository: healthMetricsRepository,
                healthSyncSettingsStore: healthSyncSettingsStore,
                notificationPermissionRepository: notificationPermissionRepository,
                weightLogRepository: weightLogRepository,
                goalServices: goalServices
            )
        }
    }
}
