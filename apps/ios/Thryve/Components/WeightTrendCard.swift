import Charts
import SwiftUI

/// Story 11-02 — the Dashboard's full-width Weight card: a line chart of
/// logged weight (Story 11-01) for the last 7 or 30 days, the latest value
/// and the change over the range. Styled like the Apple Health cards above
/// it. Tapping the title or chart pushes `linkValue` (the caller's route
/// to the Weight Log); the 7D / 30D toggle is a separate sibling button, so
/// switching range never navigates.
struct WeightTrendCard<LinkValue: Hashable>: View {
    let viewModel: WeightTrendViewModel
    let linkValue: LinkValue

    var body: some View {
        VStack(alignment: .leading, spacing: Spacing.md) {
            HStack(alignment: .top) {
                NavigationLink(value: linkValue) {
                    titleBlock
                        .frame(maxWidth: .infinity, alignment: .leading)
                        .contentShape(Rectangle())
                }
                .buttonStyle(.plain)

                rangeToggle
            }

            NavigationLink(value: linkValue) {
                Group {
                    if viewModel.isEmpty {
                        emptyState
                    } else {
                        chart
                    }
                }
                .contentShape(Rectangle())
            }
            .buttonStyle(.plain)
        }
        .padding(Spacing.md)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(Color(hex: 0x1E2126))
        .clipShape(RoundedRectangle(cornerRadius: 12))
    }

    // MARK: - Criterion 4: title, latest weight, change, range toggle

    private var titleBlock: some View {
        VStack(alignment: .leading, spacing: 2) {
                HStack(spacing: Spacing.xs) {
                    Image(systemName: "scalemass")
                        .foregroundStyle(Color.thryvePrimaryContainer)
                    Text("WEIGHT")
                        .font(.thryveLabelCaps)
                        .foregroundStyle(Color.thryveOnSurfaceVariant)
                }

                // Story 19-03 — the goal's status.
                if let status = viewModel.goalStatus {
                    Text(status.uppercased())
                        .font(.thryveLabelCaps)
                        .foregroundStyle(status == "On track" ? Color.thryveAccent : Color.thryveTertiaryFixedDim)
                }
                if let days = viewModel.goalDaysText {
                    Text(days)
                        .font(.thryveLabelCaps)
                        .foregroundStyle(Color.thryveOutline)
                }
                if let latest = viewModel.latestWeightKg {
                    HStack(alignment: .firstTextBaseline, spacing: Spacing.sm) {
                        (Text(Self.format(latest)) + Text(" kg").font(.thryveHeadlineMedium))
                            .font(.thryveStatValue)
                            .foregroundStyle(Color.thryvePrimaryContainer)
                        if let change = viewModel.changeKg {
                            // Neutral colour: whether down is good depends
                            // on the user's goal.
                            Text(Self.formatChange(change))
                                .font(.thryveLabelCaps)
                                .foregroundStyle(Color.thryveOnSurfaceVariant)
                        }
                    }
                }
        }
    }

    // MARK: - Criterion 2: 7D / 30D

    private var rangeToggle: some View {
        HStack(spacing: 2) {
            ForEach(WeightTrendViewModel.Range.allCases) { range in
                Button {
                    Task { await viewModel.selectRange(range) }
                } label: {
                    Text(range.label)
                        .font(.thryveLabelCaps)
                        .foregroundStyle(viewModel.range == range ? Color.thryveOnPrimary : Color.thryveOnSurfaceVariant)
                        .padding(.horizontal, Spacing.sm)
                        .padding(.vertical, Spacing.xs)
                        .background(viewModel.range == range ? Color.thryvePrimaryContainer : Color.clear)
                        .clipShape(Capsule())
                }
                .buttonStyle(.plain)
            }
        }
        .padding(2)
        .background(Color.thryveSurfaceContainerHigh)
        .clipShape(Capsule())
    }

    // MARK: - Criterion 3: one point per logged day, connected; the x-axis
    // spans the whole range.

    private var chart: some View {
        Chart {
            // Story 19-03 — the goal's target, dashed, under the logged line.
            ForEach(viewModel.targetPoints) { point in
                LineMark(
                    x: .value("Date", point.date, unit: .day),
                    y: .value("Weight", point.weightKg),
                    series: .value("Series", "Target")
                )
                .foregroundStyle(Color.thryveAccent.opacity(0.8))
                .lineStyle(StrokeStyle(lineWidth: 1.5, dash: [4, 4]))
            }
            ForEach(viewModel.points) { point in
            LineMark(
                x: .value("Date", point.date, unit: .day),
                y: .value("Weight", point.weightKg),
                series: .value("Series", "Weight")
            )
            .foregroundStyle(Color.thryvePrimaryContainer)
            .lineStyle(StrokeStyle(lineWidth: 2.5, lineCap: .round, lineJoin: .round))
            .interpolationMethod(.monotone)

            PointMark(
                x: .value("Date", point.date, unit: .day),
                y: .value("Weight", point.weightKg)
            )
            .foregroundStyle(Color.thryvePrimaryContainer)
            .symbolSize(viewModel.points.count == 1 ? 60 : 24)
            }
        }
        .chartXScale(domain: viewModel.dateDomain)
        .chartYScale(domain: yDomain)
        .chartXAxis {
            AxisMarks(values: .stride(by: .day, count: viewModel.range == .week ? 1 : 7)) { _ in
                AxisGridLine().foregroundStyle(Color.thryveOutlineVariant.opacity(0.5))
                AxisValueLabel(format: viewModel.range == .week ? .dateTime.weekday(.narrow) : .dateTime.month(.abbreviated).day())
                    .foregroundStyle(Color.thryveOnSurfaceVariant)
            }
        }
        .chartYAxis {
            AxisMarks(position: .trailing, values: .automatic(desiredCount: 3)) { _ in
                AxisGridLine().foregroundStyle(Color.thryveOutlineVariant.opacity(0.5))
                AxisValueLabel().foregroundStyle(Color.thryveOnSurfaceVariant)
            }
        }
        .frame(height: 160)
        .accessibilityLabel("Weight over the last \(viewModel.range.rawValue) days")
    }

    /// Padded around the data so a flat week isn't a line glued to an edge.
    private var yDomain: ClosedRange<Double> {
        let weights = viewModel.points.map(\.weightKg) + viewModel.targetPoints.map(\.weightKg)
        guard let low = weights.min(), let high = weights.max() else { return 0 ... 1 }
        let padding = max((high - low) * 0.2, 1)
        return (low - padding) ... (high + padding)
    }

    // MARK: - Criterion 5

    private var emptyState: some View {
        HStack(spacing: Spacing.sm) {
            Image(systemName: "chart.xyaxis.line")
                .foregroundStyle(Color.thryveOutline)
            Text("Log your weight to see your trend")
                .font(.thryveBodyMedium)
                .foregroundStyle(Color.thryveOnSurfaceVariant)
            Spacer()
            Image(systemName: "chevron.right")
                .foregroundStyle(Color.thryveOutline)
        }
        .frame(minHeight: 60)
    }

    private static func format(_ weightKg: Double) -> String {
        weightKg.formatted(.number.precision(.fractionLength(0 ... 1)))
    }

    private static func formatChange(_ changeKg: Double) -> String {
        let magnitude = abs(changeKg).formatted(.number.precision(.fractionLength(0 ... 1)))
        if abs(changeKg) < 0.05 { return "± 0 kg" }
        return "\(changeKg < 0 ? "−" : "+")\(magnitude) kg"
    }
}
