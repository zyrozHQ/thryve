import SwiftUI

/// Top-level navigation: the 4-tab bottom bar. Workout is first, so it's the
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
                onNavigateToHabits: { selectedTab = .habits }
            )
        case .habits: HabitsView(habitRepository: habitRepository)
        case .library: LibraryView(exerciseRepository: exerciseRepository)
        case .progress: ProgressTabView(onClearCache: onClearCache)
        }
    }
}
