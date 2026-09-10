import SwiftUI

/// Picks onboarding vs. main navigation based on launch state — onboarding
/// isn't built yet (Epic 01), so this always shows the tab shell for now.
struct AppRootView: View {
    let appEnvironment: AppEnvironment

    var body: some View {
        AppRootNavigation()
            .task {
                await appEnvironment.performHealthCheckSmokeTest()
            }
    }
}
