import SwiftUI

/// Story 11-01 — pushed from Settings' tools group. Today's card on top
/// (log once, then edit in place), past entries below, read-only. No
/// reference design exists; it follows Settings' own card and row styling.
struct WeightLogView: View {
    @State private var viewModel: WeightLogViewModel
    @FocusState private var isFieldFocused: Bool

    init(weightLogRepository: WeightLogRepository, goalServices: GoalServices? = nil) {
        _viewModel = State(initialValue: WeightLogViewModel(weightLogRepository: weightLogRepository, goalServices: goalServices))
    }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: Spacing.lg) {
                todayCard
                if viewModel.hasGoal { weighInReminderToggle }
                historySection
            }
            .padding(Spacing.containerMargin)
        }
        .background(Color.thryveSurface)
        .navigationTitle("Weight Log")
        .navigationBarTitleDisplayMode(.inline)
        .task { await viewModel.onAppear() }
    }

    // MARK: - Criteria 2/3: today's entry

    private var todayCard: some View {
        VStack(alignment: .leading, spacing: Spacing.sm) {
            HStack {
                Text("TODAY")
                    .font(.thryveLabelCaps)
                    .tracking(1)
                    .foregroundStyle(Color.thryveOutline)
                Spacer()
                Text(Date.now.formatted(.dateTime.weekday(.wide).month(.abbreviated).day()))
                    .font(.thryveBodyMedium)
                    .foregroundStyle(Color.thryveOnSurfaceVariant)
            }

            if viewModel.showsEntryField {
                entryField
            } else if let entry = viewModel.todayEntry {
                loggedValue(entry)
            }

            if let error = viewModel.errorMessage {
                Text(error)
                    .font(.thryveBodyMedium)
                    .foregroundStyle(.red)
            }
        }
        .padding(Spacing.md)
        .background(Color.thryveSurfaceContainer)
        .clipShape(RoundedRectangle(cornerRadius: 12))
    }

    private var entryField: some View {
        VStack(alignment: .leading, spacing: Spacing.sm) {
            HStack(alignment: .firstTextBaseline, spacing: Spacing.xs) {
                TextField("0.0", text: $viewModel.weightInput)
                    .keyboardType(.decimalPad)
                    .font(.thryveStatValue)
                    .foregroundStyle(Color.thryveOnSurface)
                    .focused($isFieldFocused)
                Text("kg")
                    .font(.thryveHeadlineMedium)
                    .foregroundStyle(Color.thryveOnSurfaceVariant)
            }

            // Story 19-03 — waist at the navel, every two weeks (optional).
            HStack(alignment: .firstTextBaseline, spacing: Spacing.xs) {
                TextField("Waist (optional)", text: $viewModel.waistInput)
                    .keyboardType(.decimalPad)
                    .font(.thryveBodyLarge)
                    .foregroundStyle(Color.thryveOnSurface)
                Text("cm waist")
                    .font(.thryveLabelCaps)
                    .foregroundStyle(Color.thryveOnSurfaceVariant)
            }

            HStack(spacing: Spacing.sm) {
                if viewModel.isEditing {
                    Button("CANCEL") {
                        isFieldFocused = false
                        viewModel.cancelEditing()
                    }
                    .font(.thryveLabelCaps)
                    .foregroundStyle(Color.thryveOnSurfaceVariant)
                    .frame(maxWidth: .infinity, minHeight: 44)
                    .background(Color.thryveSurfaceContainerHigh)
                    .clipShape(RoundedRectangle(cornerRadius: 8))
                }

                Button {
                    isFieldFocused = false
                    Task { await viewModel.save() }
                } label: {
                    Group {
                        if viewModel.isSaving {
                            ProgressView().tint(Color.thryveOnPrimary)
                        } else {
                            Text(viewModel.isEditing ? "SAVE" : "LOG")
                        }
                    }
                    .font(.thryveLabelCaps)
                    .foregroundStyle(Color.thryveOnPrimary)
                    .frame(maxWidth: .infinity, minHeight: 44)
                    .background(Color.thryvePrimaryContainer)
                    .clipShape(RoundedRectangle(cornerRadius: 8))
                }
                .buttonStyle(.plain)
                .disabled(viewModel.isSaving)
            }
        }
    }

    private var weighInReminderToggle: some View {
        Toggle(isOn: Binding(get: { viewModel.weighInRemindersEnabled }, set: { on in Task { await viewModel.setWeighInRemindersEnabled(on) } })) {
            VStack(alignment: .leading, spacing: 2) {
                Text("WEIGH-IN REMINDER").font(.thryveLabelCaps).foregroundStyle(Color.thryveOnSurface)
                Text("06:30 on your goal's weigh-in day").font(.thryveBodyMedium).foregroundStyle(Color.thryveOnSurfaceVariant)
            }
        }
        .tint(Color.thryveAccent)
        .padding(Spacing.md)
        .background(Color.thryveSurfaceContainer)
        .clipShape(RoundedRectangle(cornerRadius: 12))
    }

    private func loggedValue(_ entry: WeightLog) -> some View {
        HStack(alignment: .firstTextBaseline) {
            Text(WeightLogViewModel.format(entry.weightKg))
                .font(.thryveStatValue)
                .foregroundStyle(Color.thryvePrimaryFixedDim)
            Text("kg")
                .font(.thryveHeadlineMedium)
                .foregroundStyle(Color.thryveOnSurfaceVariant)
            if let waist = entry.waistCm {
                Text("· \(WeightLogViewModel.format(waist)) cm waist")
                    .font(.thryveLabelCaps)
                    .foregroundStyle(Color.thryveOnSurfaceVariant)
            }
            Spacer()
            Button("EDIT") {
                viewModel.startEditing()
                isFieldFocused = true
            }
            .font(.thryveLabelCaps)
            .foregroundStyle(Color.thryvePrimaryFixedDim)
            .padding(.horizontal, Spacing.md)
            .frame(minHeight: 36)
            .overlay {
                Capsule().strokeBorder(Color.thryvePrimaryFixedDim.opacity(0.5), lineWidth: 1)
            }
        }
    }

    // MARK: - Criterion 4: past entries, read-only

    private var historySection: some View {
        VStack(alignment: .leading, spacing: Spacing.sm) {
            Text("HISTORY")
                .font(.thryveLabelCaps)
                .tracking(1)
                .foregroundStyle(Color.thryveOutline)

            if viewModel.history.isEmpty {
                Text(viewModel.isLoading ? "Loading…" : "No past entries yet.")
                    .font(.thryveBodyMedium)
                    .foregroundStyle(Color.thryveOnSurfaceVariant)
            } else {
                ForEach(viewModel.history) { entry in
                    HStack {
                        Text(displayDate(entry.date))
                            .font(.thryveBodyMedium)
                            .foregroundStyle(Color.thryveOnSurface)
                        Spacer()
                        Text("\(WeightLogViewModel.format(entry.weightKg)) kg")
                            .font(.thryveBodyLarge)
                            .foregroundStyle(Color.thryveOnSurface)
                    }
                    .padding(Spacing.md)
                    .background(Color.thryveSurfaceContainer)
                    .clipShape(RoundedRectangle(cornerRadius: 12))
                }
            }
        }
    }

    private static let parser: DateFormatter = {
        let formatter = DateFormatter()
        formatter.dateFormat = "yyyy-MM-dd"
        formatter.locale = Locale(identifier: "en_US_POSIX")
        formatter.timeZone = .current
        return formatter
    }()

    private func displayDate(_ dateString: String) -> String {
        guard let date = Self.parser.date(from: dateString) else { return dateString }
        return date.formatted(.dateTime.weekday(.abbreviated).month(.abbreviated).day().year())
    }
}
