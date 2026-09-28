import SwiftUI

/// Onboarding Step 01/02 — see docs/spec/idea.md's "Onboarding Step 01/02"
/// and docs/ui/onboarding-1.html for the exact reference design this ports
/// (fonts, colors, layout). Story 01-02. The unit toggle + four metric
/// cards live in `PhysicalBaselineFieldsView` (extracted for Story 09-01's
/// Settings-screen edit path, `EditPhysicalBaselineView`) — this view keeps
/// only its own onboarding-specific chrome (progress bar, eyebrow, Skip/
/// Continue footer).
struct PhysicalBaselineView: View {
    @Bindable var viewModel: PhysicalBaselineViewModel
    let onSkip: () -> Void
    let onContinue: () -> Void

    @State private var showSaveError = false

    var body: some View {
        ZStack(alignment: .top) {
            Color.thryveSurface.ignoresSafeArea()

            ScrollView {
                VStack(alignment: .leading, spacing: Spacing.md) {
                    eyebrowRow
                    header
                    PhysicalBaselineFieldsView(viewModel: viewModel)
                }
                .padding(.horizontal, Spacing.containerMargin)
                .padding(.top, 96)
                .padding(.bottom, 108)
            }

            topBar
        }
        .overlay(alignment: .bottom) { footer }
        .alert("Couldn't save", isPresented: $showSaveError) {
            Button("OK", role: .cancel) {}
        } message: {
            Text(viewModel.saveErrorMessage ?? "Something went wrong.")
        }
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
                    Text("FITNESS BASELINE")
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

            GeometryReader { geometry in
                ZStack(alignment: .leading) {
                    Capsule().fill(Color.thryveSurfaceContainerHighest)
                    Capsule()
                        .fill(Color.thryvePrimaryContainer)
                        .frame(width: geometry.size.width * 0.5)
                }
            }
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
                Text("STAGE 01 // METRIC PROTOCOL")
                    .font(.thryveLabelCaps)
                    .tracking(2)
                    .foregroundStyle(Color.thryvePrimaryContainer)
            }
            Spacer()
            Text("STEP 01 / 02")
                .font(.thryveLabelCaps)
                .tracking(1)
                .foregroundStyle(Color.thryveOnSurfaceVariant)
        }
    }

    private var header: some View {
        VStack(alignment: .leading, spacing: Spacing.xs) {
            Text("SET YOUR PHYSICAL BASELINE")
                .font(.thryveHeadlineLarge)
                .tracking(1.5)
                .foregroundStyle(Color.thryveOnSurface)
            Text("Precision metrics drive tailored protocols. Adjust your parameters below.")
                .font(.thryveBodyMedium)
                .foregroundStyle(Color.thryveOnSurfaceVariant)
        }
        .padding(.bottom, Spacing.xs)
    }

    // MARK: - Footer

    private var footer: some View {
        HStack(spacing: Spacing.gutter) {
            Button("Skip", action: onSkip)
                .font(.thryveLabelCaps)
                .tracking(1)
                .foregroundStyle(Color.thryveOutline)
                .frame(minHeight: 48)
                .padding(.horizontal, Spacing.md)

            Button(action: handleContinue) {
                HStack(spacing: Spacing.xs) {
                    if viewModel.isSaving {
                        ProgressView().tint(Color.thryveOnPrimary)
                    } else {
                        Text("Continue")
                        Image(systemName: "arrow.right")
                    }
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
            .disabled(viewModel.isSaving)
        }
        .padding(.horizontal, Spacing.containerMargin)
        .padding(.vertical, Spacing.md)
        .background(.ultraThinMaterial)
    }

    private func handleContinue() {
        Task {
            let saved = await viewModel.save()
            if saved {
                onContinue()
            } else {
                showSaveError = true
            }
        }
    }
}

/// The small pulsing "live" indicator dot next to "STAGE 01 // METRIC PROTOCOL".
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
