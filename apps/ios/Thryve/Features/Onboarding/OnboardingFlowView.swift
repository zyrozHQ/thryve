import SwiftUI

/// Coordinates onboarding's two steps (docs/spec/idea.md's "Onboarding"
/// pillar): Physical Baseline (Story 01-02) then Health Sync (Story 01-03).
///
/// Skip, from either step, jumps straight to the Dashboard (Criterion 5) —
/// it calls `onFinished` directly rather than advancing `step`. Continue on
/// Physical Baseline only advances the local `step` state; only Health
/// Sync's own Continue calls `onFinished` for real completion.
struct OnboardingFlowView: View {
    let profileRepository: ProfileRepository
    let healthMetricsRepository: HealthMetricsRepository
    let healthSyncSettingsStore: HealthSyncSettingsStore
    let onFinished: () -> Void

    private enum Step {
        case physicalBaseline
        case healthSync
    }

    @State private var step: Step = .physicalBaseline

    var body: some View {
        switch step {
        case .physicalBaseline:
            PhysicalBaselineView(
                viewModel: PhysicalBaselineViewModel(profileRepository: profileRepository),
                onSkip: onFinished,
                onContinue: { step = .healthSync }
            )
        case .healthSync:
            HealthSyncView(
                viewModel: HealthSyncViewModel(healthMetricsRepository: healthMetricsRepository, healthSyncSettingsStore: healthSyncSettingsStore),
                onSkip: onFinished,
                onContinue: onFinished
            )
        }
    }
}
