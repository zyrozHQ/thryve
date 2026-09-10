import SwiftUI

/// Stand-in for onboarding's Health Sync step (Story 01-03) — Physical
/// Baseline (Story 01-02) now has its own real `PhysicalBaselineView`; this
/// remains step 2 of `OnboardingFlowView` until Health Sync is built.
/// Tapping Continue here marks onboarding complete and routes to Main, the
/// same way the real Health Sync step eventually will.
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
