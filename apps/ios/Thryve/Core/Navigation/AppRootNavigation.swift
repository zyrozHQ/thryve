import SwiftUI

/// Top-level navigation: the 4-tab bottom bar. Workout is first, so it's the
/// active/default tab on launch (Criterion 2) with no extra selection state.
struct AppRootNavigation: View {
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
        case .workout: WorkoutView()
        case .habits: HabitsView()
        case .library: LibraryView()
        case .progress: ProgressTabView()
        }
    }
}
