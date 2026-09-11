import SwiftUI

/// Onboarding Step 02/02 — see docs/spec/spec.md#05 for the full flow this
/// implements. No user-supplied HTML mockup exists for this screen (unlike
/// Story 01-02's Physical Baseline) — chrome (header/eyebrow/progress bar/
/// footer) intentionally mirrors `PhysicalBaselineView`'s for visual
/// consistency, per docs/spec/idea.md's "same fixed Skip / Continue footer
/// as step 1" note. Story 01-03.
struct HealthSyncView: View {
    @Bindable var viewModel: HealthSyncViewModel
    let onSkip: () -> Void
    let onContinue: () -> Void

    var body: some View {
        ZStack(alignment: .top) {
            Color.thryveSurface.ignoresSafeArea()

            ScrollView {
                VStack(alignment: .leading, spacing: Spacing.md) {
                    eyebrowRow
                    header
                    healthCard
                }
                .padding(.horizontal, Spacing.containerMargin)
                .padding(.top, 96)
                .padding(.bottom, 108)
            }

            topBar
        }
        .overlay(alignment: .bottom) { footer }
    }

    // MARK: - Top chrome

    private var topBar: some View {
        VStack(spacing: Spacing.xs) {
            HStack {
                Image(systemName: "chevron.left")
                    .font(.system(size: 20, weight: .semibold))
                    .foregroundStyle(Color.thryveOnSurface)
                    .frame(width: 44, height: 44)

                Spacer()

                VStack(spacing: 2) {
                    Text("THRYVE HEALTH")
                        .font(.thryveLabelCaps)
                        .tracking(2)
                        .foregroundStyle(Color.thryvePrimaryContainer)
                    Text("HEALTH SYNC")
                        .font(.thryveHeadlineMedium)
                        .tracking(1)
                        .foregroundStyle(Color.thryveOnSurface)
                }

                Spacer()

                Circle()
                    .fill(Color.thryvePrimaryContainer.opacity(0.9))
                    .frame(width: 32, height: 32)
                    .overlay {
                        Image(systemName: "person.fill")
                            .font(.system(size: 14))
                            .foregroundStyle(Color.thryveOnPrimary)
                    }
            }

            // Criterion 1: progress bar shows 100% — this is onboarding's
            // last step.
            Capsule()
                .fill(Color.thryvePrimaryContainer)
                .frame(height: 3)
        }
        .padding(.horizontal, Spacing.containerMargin)
        .padding(.top, Spacing.lg)
        .padding(.bottom, Spacing.sm)
        .background(Color.thryveSurface.opacity(0.85))
        .background(.ultraThinMaterial)
    }

    // MARK: - Header

    private var eyebrowRow: some View {
        HStack {
            HStack(spacing: Spacing.xs) {
                PulsingDot()
                // Criterion 1
                Text("STAGE 02 // SYNC PROTOCOL")
                    .font(.thryveLabelCaps)
                    .tracking(2)
                    .foregroundStyle(Color.thryvePrimaryContainer)
            }
            Spacer()
            Text("STEP 02 / 02")
                .font(.thryveLabelCaps)
                .tracking(1)
                .foregroundStyle(Color.thryveOnSurfaceVariant)
        }
    }

    private var header: some View {
        VStack(alignment: .leading, spacing: Spacing.xs) {
            // Criterion 1
            Text("HEALTH SYNC")
                .font(.thryveHeadlineLarge)
                .tracking(1.5)
                .foregroundStyle(Color.thryveOnSurface)
            Text("Mirror your Apple Health data to power your Dashboard's live stats.")
                .font(.thryveBodyMedium)
                .foregroundStyle(Color.thryveOnSurfaceVariant)
        }
        .padding(.bottom, Spacing.xs)
    }

    // MARK: - Apple Health Integration card

    private var healthCard: some View {
        VStack(alignment: .leading, spacing: Spacing.md) {
            HStack {
                HStack(spacing: Spacing.xs) {
                    Image(systemName: "heart.fill")
                        .foregroundStyle(Color.thryvePrimaryContainer)
                    Text("APPLE HEALTH INTEGRATION")
                        .font(.thryveLabelCaps)
                        .tracking(1)
                        .foregroundStyle(Color.thryveOutline)
                }
                Spacer()
                if viewModel.isSyncing {
                    ProgressView()
                        .tint(Color.thryvePrimaryContainer)
                }
            }

            HStack {
                VStack(alignment: .leading, spacing: 2) {
                    Text("Auto-Sync Enabled")
                        .font(.thryveBodyLarge)
                        .foregroundStyle(Color.thryveOnSurface)
                    Text(viewModel.isAutoSyncEnabled ? "Live data mirrored below" : "Off — Continue works either way")
                        .font(.thryveBodyMedium)
                        .foregroundStyle(Color.thryveOnSurfaceVariant)
                }
                Spacer()
                Toggle(
                    "",
                    isOn: Binding(
                        get: { viewModel.isAutoSyncEnabled },
                        set: { newValue in
                            if newValue {
                                Task { await viewModel.enableAutoSync() }
                            } else {
                                viewModel.disableAutoSync()
                            }
                        }
                    )
                )
                .labelsHidden()
                .tint(Color.thryvePrimaryContainer)
                .disabled(viewModel.isSyncing)
            }

            metricMirrorGrid
        }
        .padding(Spacing.md)
        .background(Color.thryveSurfaceContainer)
        .clipShape(RoundedRectangle(cornerRadius: 12))
    }

    private var metricMirrorGrid: some View {
        HStack(spacing: Spacing.gutter) {
            metricTile(title: "RESTING HR", value: formatted(viewModel.metrics?.restingHeartRateBPM), unit: "BPM")
            metricTile(title: "STEP PACE", value: formatted(viewModel.metrics?.stepCount), unit: "STEPS")
            metricTile(title: "BURN GOAL", value: formatted(viewModel.metrics?.activeEnergyBurnedKcal), unit: "KCAL")
        }
    }

    private func metricTile(title: String, value: String, unit: String) -> some View {
        VStack(spacing: Spacing.xs) {
            Text(title)
                .font(.thryveLabelCaps)
                .foregroundStyle(Color.thryveOutline)
            Text(value)
                .font(.thryveStatValue)
                .foregroundStyle(Color.thryveOnSurface)
            Text(unit)
                .font(.thryveLabelCaps)
                .foregroundStyle(Color.thryvePrimaryContainer)
        }
        .frame(maxWidth: .infinity)
        .padding(.vertical, Spacing.sm)
        .background(Color.thryveSurfaceContainerHigh)
        .clipShape(RoundedRectangle(cornerRadius: 8))
    }

    /// Criterion behind the scenes: an unsynced/empty value shows "--", never
    /// zero (zero would misleadingly imply a real reading) — exact
    /// placeholder visuals aren't specified in the spec, this is a
    /// deliberate reasonable choice.
    private func formatted(_ value: Double?) -> String {
        guard let value else { return "--" }
        return String(format: "%.0f", value)
    }

    // MARK: - Footer
    //
    // Criteria 4/5: Skip and Continue are never gated by `viewModel`'s
    // syncing/enabled state — both always call straight through to
    // `onSkip`/`onContinue` regardless of whether Health Sync succeeded,
    // was denied, or was never attempted.

    private var footer: some View {
        HStack(spacing: Spacing.gutter) {
            Button("Skip", action: onSkip)
                .font(.thryveLabelCaps)
                .tracking(1)
                .foregroundStyle(Color.thryveOutline)
                .frame(minHeight: 48)
                .padding(.horizontal, Spacing.md)

            Button(action: onContinue) {
                HStack(spacing: Spacing.xs) {
                    Text("Continue")
                    Image(systemName: "arrow.right")
                }
                .font(.thryveHeadlineMedium)
                .tracking(1)
                .foregroundStyle(Color.thryveOnPrimary)
                .frame(maxWidth: .infinity, minHeight: 52)
                .background(Color.thryvePrimaryContainer)
                .clipShape(RoundedRectangle(cornerRadius: 8))
                .shadow(color: Color.thryvePrimaryContainer.opacity(0.25), radius: 12)
            }
            .buttonStyle(.plain)
        }
        .padding(.horizontal, Spacing.containerMargin)
        .padding(.vertical, Spacing.md)
        .background(.ultraThinMaterial)
    }
}

/// The small pulsing "live" indicator dot next to the eyebrow — duplicated
/// from `PhysicalBaselineView` rather than shared, since both are small,
/// self-contained, and each screen's file stays independently readable
/// (matches this codebase's existing style of screen-local private helpers).
private struct PulsingDot: View {
    @State private var isVisible = true

    var body: some View {
        Circle()
            .fill(Color.thryvePrimaryContainer)
            .frame(width: 6, height: 6)
            .opacity(isVisible ? 1 : 0.3)
            .onAppear {
                withAnimation(.easeInOut(duration: 1).repeatForever(autoreverses: true)) {
                    isVisible.toggle()
                }
            }
    }
}
