import SwiftUI

@main
struct ThryveApp: App {
    private let appEnvironment = AppEnvironment()

    var body: some Scene {
        WindowGroup {
            AppRootView(appEnvironment: appEnvironment)
                .preferredColorScheme(.dark)
        }
    }
}
