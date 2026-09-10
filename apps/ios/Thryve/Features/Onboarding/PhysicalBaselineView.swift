import SwiftUI

/// Onboarding Step 01/02 — see docs/spec/idea.md's "Onboarding Step 01/02"
/// and docs/ui/onboarding-1.html for the exact reference design this ports
/// (fonts, colors, layout). Story 01-02.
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
                    unitTogglePill
                    currentWeightCard
                    targetWeightCard
                    HStack(spacing: Spacing.gutter) {
                        heightCard
                        bodyFatCard
                    }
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

    private var unitTogglePill: some View {
        HStack(spacing: Spacing.xs) {
            unitToggleButton(title: "KG / CM", isActive: viewModel.isMetric) { viewModel.isMetric = true }
            unitToggleButton(title: "LBS / IN", isActive: !viewModel.isMetric) { viewModel.isMetric = false }
        }
        .padding(Spacing.xs)
        .background(Color.thryveSurfaceContainerLow)
        .clipShape(Capsule())
        .frame(maxWidth: 220)
        .frame(maxWidth: .infinity, alignment: .trailing)
    }

    private func unitToggleButton(title: String, isActive: Bool, action: @escaping () -> Void) -> some View {
        Button(action: action) {
            Text(title)
                .font(.thryveLabelCaps)
                .foregroundStyle(isActive ? Color.thryveOnPrimary : Color.thryveOutline)
                .frame(maxWidth: .infinity)
                .padding(.vertical, Spacing.xs)
                .background(isActive ? Color.thryvePrimaryContainer : .clear)
                .clipShape(Capsule())
        }
        .buttonStyle(.plain)
    }

    // MARK: - Card 1: Current Weight

    private var currentWeightCard: some View {
        MetricCard {
            HStack {
                HStack(spacing: Spacing.xs) {
                    Image(systemName: "scalemass")
                        .foregroundStyle(Color.thryvePrimaryContainer)
                    Text("CURRENT WEIGHT")
                        .font(.thryveLabelCaps)
                        .tracking(1)
                        .foregroundStyle(Color.thryveOutline)
                }
                Spacer()
                Text("STARTING WEIGHT")
                    .font(.thryveLabelCaps)
                    .foregroundStyle(Color.thryveOnSurfaceVariant)
                    .padding(.horizontal, Spacing.sm)
                    .padding(.vertical, 3)
                    .background(Color.thryveSurfaceContainerHigh)
                    .clipShape(Capsule())
            }

            valueDisplay(value: viewModel.displayedCurrentWeight, unit: viewModel.weightUnitLabel, tint: .thryvePrimaryContainer)
            tickRuler

            stepperSliderRow(
                value: Binding(
                    get: { viewModel.displayedCurrentWeight },
                    set: { viewModel.displayedCurrentWeight = $0 }
                ),
                range: viewModel.weightSliderRange,
                tint: .thryvePrimaryContainer,
                onDecrement: viewModel.decrementCurrentWeight,
                onIncrement: viewModel.incrementCurrentWeight
            )
        }
    }

    private var tickRuler: some View {
        HStack {
            ForEach(0..<7, id: \.self) { index in
                Capsule()
                    .fill(index == 3 ? Color.thryvePrimaryContainer : Color.thryveOutline.opacity(0.6))
                    .frame(width: index == 3 ? 4 : 2, height: index == 3 ? 20 : (index % 2 == 0 ? 8 : 12))
                    .shadow(color: index == 3 ? Color.thryvePrimaryContainer.opacity(0.5) : .clear, radius: 4)
                if index < 6 { Spacer() }
            }
        }
        .padding(.horizontal, Spacing.md)
        .padding(.vertical, Spacing.xs)
    }

    // MARK: - Card 2: Target Goal Weight

    private var targetWeightCard: some View {
        MetricCard {
            HStack {
                HStack(spacing: Spacing.xs) {
                    Image(systemName: "target")
                        .foregroundStyle(Color.thryveSecondaryContainer)
                    Text("TARGET GOAL WEIGHT")
                        .font(.thryveLabelCaps)
                        .tracking(1)
                        .foregroundStyle(Color.thryveOutline)
                }
                Spacer()
                deltaBadge
            }

            valueDisplay(value: viewModel.displayedTargetWeight, unit: viewModel.weightUnitLabel, tint: .thryveSecondaryContainer)

            stepperSliderRow(
                value: Binding(
                    get: { viewModel.displayedTargetWeight },
                    set: { viewModel.displayedTargetWeight = $0 }
                ),
                range: viewModel.weightSliderRange,
                tint: .thryveSecondaryContainer,
                onDecrement: viewModel.decrementTargetWeight,
                onIncrement: viewModel.incrementTargetWeight
            )
        }
    }

    private var deltaBadge: some View {
        let icon = switch viewModel.weightGoalProtocol {
        case .cut: "arrow.down.right"
        case .bulk: "arrow.up.right"
        case .maintenance: "arrow.right"
        }
        return HStack(spacing: Spacing.xs) {
            Image(systemName: icon).font(.system(size: 11))
            Text(viewModel.deltaText)
        }
        .font(.thryveLabelCaps)
        .foregroundStyle(Color.thryveSecondaryContainer)
        .padding(.horizontal, Spacing.sm)
        .padding(.vertical, 3)
        .background(Color.thryveSecondaryContainer.opacity(0.1))
        .clipShape(Capsule())
    }

    // MARK: - Card 3: Height / Body Fat

    private var heightCard: some View {
        CompactMetricCard(
            title: "HEIGHT",
            systemImage: "ruler",
            value: formatted(viewModel.displayedHeight, decimals: 0),
            unit: viewModel.heightUnitLabel,
            unitTint: .thryvePrimaryContainer,
            onDecrement: viewModel.decrementHeight,
            onIncrement: viewModel.incrementHeight,
            decrementLabel: "-1",
            incrementLabel: "+1"
        )
    }

    private var bodyFatCard: some View {
        CompactMetricCard(
            title: "EST. BODY FAT",
            systemImage: "chart.pie.fill",
            value: "\(viewModel.bodyFatPercent)",
            unit: "%",
            unitTint: .thryveTertiaryFixedDim,
            onDecrement: viewModel.decrementBodyFat,
            onIncrement: viewModel.incrementBodyFat,
            decrementLabel: "-1%",
            incrementLabel: "+1%"
        )
    }

    // MARK: - Shared row builders

    private func valueDisplay(value: Double, unit: String, tint: Color) -> some View {
        HStack(alignment: .lastTextBaseline, spacing: Spacing.xs) {
            Text(formatted(value, decimals: 1))
                .font(.thryveDisplayLarge)
                .tracking(1)
                .foregroundStyle(Color.thryveOnSurface)
            Text(unit)
                .font(.thryveHeadlineMedium)
                .foregroundStyle(tint)
        }
        .frame(maxWidth: .infinity)
        .padding(.vertical, Spacing.xs)
    }

    private func stepperSliderRow(
        value: Binding<Double>,
        range: ClosedRange<Double>,
        tint: Color,
        onDecrement: @escaping () -> Void,
        onIncrement: @escaping () -> Void
    ) -> some View {
        HStack(spacing: Spacing.gutter) {
            stepButton(label: "- 0.5", action: onDecrement)
            Slider(value: value, in: range, step: 0.5)
                .tint(tint)
            stepButton(label: "+ 0.5", action: onIncrement)
        }
    }

    private func stepButton(label: String, action: @escaping () -> Void) -> some View {
        Button(action: action) {
            Text(label)
                .font(.thryveLabelCaps)
                .foregroundStyle(Color.thryveOnSurface)
                .frame(width: 48, height: 48)
                .background(Color.thryveSurfaceContainerHigh)
                .clipShape(RoundedRectangle(cornerRadius: 8))
        }
        .buttonStyle(.plain)
    }

    private func formatted(_ value: Double, decimals: Int) -> String {
        String(format: "%.\(decimals)f", value)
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

/// Card container shared by the Current Weight / Target Goal Weight cards.
private struct MetricCard<Content: View>: View {
    @ViewBuilder let content: Content

    var body: some View {
        VStack(alignment: .leading, spacing: Spacing.sm) {
            content
        }
        .padding(Spacing.md)
        .background(Color.thryveSurfaceContainer)
        .clipShape(RoundedRectangle(cornerRadius: 12))
    }
}

/// Compact two-column card shared by the Height / Body Fat cards.
private struct CompactMetricCard: View {
    let title: String
    let systemImage: String
    let value: String
    let unit: String
    let unitTint: Color
    let onDecrement: () -> Void
    let onIncrement: () -> Void
    let decrementLabel: String
    let incrementLabel: String

    var body: some View {
        VStack(alignment: .leading, spacing: Spacing.xs) {
            HStack {
                Text(title)
                    .font(.thryveLabelCaps)
                    .tracking(1)
                    .foregroundStyle(Color.thryveOutline)
                Spacer()
                Image(systemName: systemImage)
                    .font(.system(size: 15))
                    .foregroundStyle(Color.thryveOutline)
            }

            HStack(alignment: .lastTextBaseline, spacing: Spacing.xs) {
                Text(value)
                    .font(.thryveStatValue)
                    .foregroundStyle(Color.thryveOnSurface)
                Text(unit)
                    .font(.thryveLabelCaps)
                    .foregroundStyle(unitTint)
            }
            .padding(.vertical, Spacing.xs)

            HStack(spacing: Spacing.xs) {
                compactButton(decrementLabel, action: onDecrement)
                compactButton(incrementLabel, action: onIncrement)
            }
        }
        .padding(Spacing.md)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(Color.thryveSurfaceContainer)
        .clipShape(RoundedRectangle(cornerRadius: 12))
    }

    private func compactButton(_ label: String, action: @escaping () -> Void) -> some View {
        Button(action: action) {
            Text(label)
                .font(.thryveLabelCaps)
                .foregroundStyle(Color.thryveOnSurface)
                .frame(maxWidth: .infinity)
                .frame(height: 36)
                .background(Color.thryveSurfaceContainerHigh)
                .clipShape(RoundedRectangle(cornerRadius: 8))
        }
        .buttonStyle(.plain)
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
