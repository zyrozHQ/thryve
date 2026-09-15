import SwiftUI

/// Still a placeholder ahead of Epic 05/06's real Workout tab/Dashboard —
/// shows just the live Apple Health values, with a previous-day/back-to-
/// today navigator, as a testing convenience (see `WorkoutViewModel`'s doc
/// comment), at the user's request. The Daily Habits preview (Story
/// 04-01) is real product content, though — see that view model's doc
/// comment for why it lives here for now.
struct WorkoutView: View {
    @State private var viewModel: WorkoutViewModel
    let onNavigateToHabits: () -> Void

    init(healthMetricsRepository: HealthMetricsRepository, habitRepository: HabitRepository, onNavigateToHabits: @escaping () -> Void) {
        _viewModel = State(initialValue: WorkoutViewModel(healthMetricsRepository: healthMetricsRepository, habitRepository: habitRepository))
        self.onNavigateToHabits = onNavigateToHabits
    }

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(spacing: Spacing.lg) {
                    Text(viewModel.title)
                        .font(.thryveHeadlineLarge)
                        .foregroundStyle(Color.thryveOnSurface)

                    healthMetricsSection
                    dailyHabitsSection
                }
                .padding(Spacing.containerMargin)
                .frame(maxWidth: .infinity, alignment: .top)
            }
            .background(Color.thryveSurface)
            .navigationTitle(viewModel.title)
        }
        .task {
            await viewModel.onAppear()
        }
    }

    private var healthMetricsSection: some View {
        VStack(alignment: .leading, spacing: Spacing.sm) {
            HStack {
                Text("APPLE HEALTH (TESTING)")
                    .font(.thryveLabelCaps)
                    .tracking(1)
                    .foregroundStyle(Color.thryveOutline)
                Spacer()
                if viewModel.isLoadingHealthMetrics {
                    ProgressView().tint(Color.thryvePrimaryContainer)
                }
            }

            dateNavigationRow

            HStack(spacing: Spacing.gutter) {
                metricTile(title: "RESTING HR", value: formatted(viewModel.healthMetrics?.restingHeartRateBPM), unit: "BPM")
                metricTile(title: "STEPS", value: formatted(viewModel.healthMetrics?.stepCount), unit: "STEPS")
                metricTile(title: "ACTIVE", value: formatted(viewModel.healthMetrics?.activeEnergyBurnedKcal), unit: "KCAL")
            }
        }
        .padding(Spacing.md)
        .background(Color.thryveSurfaceContainer)
        .clipShape(RoundedRectangle(cornerRadius: 12))
    }

    private var dateNavigationRow: some View {
        HStack {
            Button {
                Task { await viewModel.goToPreviousDay() }
            } label: {
                Image(systemName: "chevron.left")
                    .foregroundStyle(Color.thryveOnSurface)
                    .frame(width: 32, height: 32)
            }
            .buttonStyle(.plain)

            Spacer()

            Text(dateLabel)
                .font(.thryveBodyMedium)
                .foregroundStyle(Color.thryveOnSurface)

            Spacer()

            if viewModel.isViewingToday {
                Color.clear.frame(width: 32, height: 32)
            } else {
                Button {
                    Task { await viewModel.goToToday() }
                } label: {
                    Text("Today")
                        .font(.thryveLabelCaps)
                        .foregroundStyle(Color.thryvePrimaryContainer)
                }
                .buttonStyle(.plain)
            }
        }
    }

    private var dateLabel: String {
        if viewModel.isViewingToday { return "Today" }
        if Calendar.current.isDateInYesterday(viewModel.selectedDate) { return "Yesterday" }
        let formatter = DateFormatter()
        formatter.dateStyle = .medium
        return formatter.string(from: viewModel.selectedDate)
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

    private func formatted(_ value: Double?) -> String {
        guard let value else { return "--" }
        return String(format: "%.0f", value)
    }

    // MARK: - Story 04-01: Daily Habits preview

    private var dailyHabitsSection: some View {
        VStack(alignment: .leading, spacing: Spacing.sm) {
            HStack {
                Text("DAILY HABITS")
                    .font(.thryveLabelCaps)
                    .tracking(1)
                    .foregroundStyle(Color.thryveOutline)
                Spacer()
                if viewModel.isLoadingDueHabits {
                    ProgressView().tint(Color.thryvePrimaryContainer)
                }
            }

            // Criterion 4: zero due habits shows a tappable link to the
            // Habits tab instead of an empty list.
            if viewModel.dueHabits.isEmpty {
                dailyHabitsEmptyState
            } else {
                // Criterion 2: 0-to-N rows, no fixed cap.
                VStack(spacing: Spacing.sm) {
                    ForEach(viewModel.dueHabits) { habit in
                        dailyHabitRow(habit)
                    }
                }
            }
        }
        .padding(Spacing.md)
        .background(Color.thryveSurfaceContainer)
        .clipShape(RoundedRectangle(cornerRadius: 12))
    }

    private var dailyHabitsEmptyState: some View {
        Button(action: onNavigateToHabits) {
            HStack {
                Text("No habits due today — view your habits")
                    .font(.thryveBodyMedium)
                    .foregroundStyle(Color.thryveOnSurfaceVariant)
                Spacer()
                Image(systemName: "chevron.right")
                    .foregroundStyle(Color.thryveOutline)
            }
        }
        .buttonStyle(.plain)
    }

    // Criterion 3: streak, name/subtitle, and a circular toggle. The
    // toggle is a static empty ring for now — actually checking a habit
    // off is Story 04-02's scope, not this one.
    private func dailyHabitRow(_ habit: Habit) -> some View {
        HStack(spacing: Spacing.md) {
            Image(systemName: "circle")
                .font(.system(size: 24))
                .foregroundStyle(Color.thryveOutline)

            VStack(alignment: .leading, spacing: 2) {
                Text(habit.name)
                    .font(.thryveBodyLarge)
                    .foregroundStyle(Color.thryveOnSurface)
                Text("STREAK: \(habit.streak) DAYS")
                    .font(.thryveLabelCaps)
                    .foregroundStyle(Color.thryvePrimaryContainer)
            }

            Spacer()
        }
    }
}
