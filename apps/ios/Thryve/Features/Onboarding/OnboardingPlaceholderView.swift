import SwiftUI

/// Stand-in for onboarding's real content (Stories 01-02/01-03) — just
/// enough to exercise this story's routing end-to-end: tapping Continue
/// marks onboarding complete and routes to Main, the same way the real
/// Health Sync step (the last onboarding screen) eventually will.
struct OnboardingPlaceholderView: View {
    let onContinue: () -> Void

    var body: some View {
        VStack(spacing: Spacing.md) {
            Text("Onboarding")
                .font(.thryveHeadlineLarge)
                .foregroundStyle(Color.thryveOnSurface)
            Text("Coming soon — Stories 01-02/01-03 build the real flow.")
                .font(.thryveBodyMedium)
                .foregroundStyle(Color.thryveOnSurfaceVariant)
                .multilineTextAlignment(.center)
            Button("Continue", action: onContinue)
                .buttonStyle(.borderedProminent)
                .tint(Color.thryveAccent)
        }
        .padding(Spacing.containerMargin)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(Color.thryveSurface)
    }
}
