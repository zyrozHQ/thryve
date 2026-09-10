import SwiftUI

/// A minimal "coming soon" placeholder for a tab root — every real screen
/// replaces this in a later epic. No taps, nothing that can crash.
struct PlaceholderScreen: View {
    let title: String

    var body: some View {
        NavigationStack {
            VStack(spacing: Spacing.md) {
                Text(title)
                    .font(.thryveHeadlineLarge)
                    .foregroundStyle(Color.thryveOnSurface)
                Text("Coming soon")
                    .font(.thryveBodyMedium)
                    .foregroundStyle(Color.thryveOnSurfaceVariant)
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .background(Color.thryveSurface)
            .navigationTitle(title)
        }
    }
}
