import SwiftUI

/// Top-level navigation: the 4-tab bottom bar. Workout is first, so it's the
/// active/default tab on launch (Criterion 2) with no extra selection state.
struct AppRootNavigation: View {
    /// Threaded down to the Progress tab's "Clear Cache" utility — see
    /// `AppRootViewModel.resetOnboarding()`.
    let onClearCache: () -> Void
    /// Threaded down to the Workout tab's testing-only Apple Health values
    /// display — see `WorkoutViewModel`'s doc comment.
    let healthMetricsRepository: HealthMetricsRepository
    /// Threaded down to the Library tab (Story 02-02).
    let exerciseRepository: ExerciseRepository
    /// Threaded down to the Habits tab (Story 03-01).
    let habitRepository: HabitRepository

    var body: some View {
        TabView {
            ForEach(AppTab.allCases, id: \.self) { tab in
                tabContent(for: tab)
                    .tabItem { Label(tab.title, systemImage: tab.systemImage) }
            }
        }
        .tint(Color.thryveAccent)
    }

    @ViewBuilder
    private func tabContent(for tab: AppTab) -> some View {
        switch tab {
        case .workout: WorkoutView(healthMetricsRepository: healthMetricsRepository)
        case .habits: HabitsView(habitRepository: habitRepository)
        case .library: LibraryView(exerciseRepository: exerciseRepository)
        case .progress: ProgressTabView(onClearCache: onClearCache)
        }
    }
}
