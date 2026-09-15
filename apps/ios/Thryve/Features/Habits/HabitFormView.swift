import SwiftUI

/// Edit Existing (`docs/spec/idea.md`) — shared by create mode (Story
/// 03-01) and edit mode (Story 03-02, `viewModel.isEditMode`). DELETE
/// HABIT is Story 03-03's scope — still absent here even in edit mode
/// until that story adds it.
struct HabitFormView: View {
    @Bindable var viewModel: HabitFormViewModel
    let onSaved: (Habit) -> Void
    @Environment(\.dismiss) private var dismiss

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: Spacing.lg) {
                nameField
                iconPicker
                repeatSection
                timeOfDaySection
                remindersSection

                if let error = viewModel.saveErrorMessage {
                    Text(error)
                        .font(.thryveBodyMedium)
                        .foregroundStyle(.red)
                }

                saveButton
                // Criterion 6 (03-01): DELETE HABIT never renders in create
                // mode. Story 03-03's scope covers edit mode's DELETE
                // HABIT — not added yet, so there's simply no such view
                // here at all in either mode for now.
            }
            .padding(Spacing.containerMargin)
        }
        .background(Color.thryveSurface)
        .navigationTitle(viewModel.isEditMode ? "Edit Habit" : "New Habit")
        .navigationBarTitleDisplayMode(.inline)
    }

    // MARK: - Habit Name

    private var nameField: some View {
        VStack(alignment: .leading, spacing: Spacing.sm) {
            sectionLabel("HABIT NAME")
            TextField("", text: $viewModel.name, prompt: Text("e.g. Drink Water").foregroundStyle(Color.thryveOutline))
                .font(.thryveBodyLarge)
                .foregroundStyle(Color.thryveOnSurface)
                .padding(Spacing.md)
                .background(Color.thryveSurfaceContainer)
                .clipShape(RoundedRectangle(cornerRadius: 8))
        }
    }

    // MARK: - Criterion 2: 6-option icon picker, single-select

    private var iconPicker: some View {
        VStack(alignment: .leading, spacing: Spacing.sm) {
            sectionLabel("ICON")
            LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: Spacing.sm), count: 3), spacing: Spacing.sm) {
                ForEach(HabitIcon.allCases) { icon in
                    iconOption(icon)
                }
            }
        }
    }

    private func iconOption(_ icon: HabitIcon) -> some View {
        let isSelected = viewModel.icon == icon
        return Button {
            viewModel.icon = icon
        } label: {
            VStack(spacing: Spacing.xs) {
                Image(systemName: icon.systemImageName)
                    .font(.system(size: 22))
                Text(icon.displayName.uppercased())
                    .font(.thryveLabelCaps)
                    .lineLimit(1)
                    .minimumScaleFactor(0.7)
            }
            .foregroundStyle(isSelected ? Color.thryveOnPrimaryContainer : Color.thryveOnSurfaceVariant)
            .frame(maxWidth: .infinity)
            .padding(.vertical, Spacing.md)
            .background(isSelected ? Color.thryvePrimaryContainer : Color.thryveSurfaceContainer)
            .clipShape(RoundedRectangle(cornerRadius: 8))
            .overlay {
                RoundedRectangle(cornerRadius: 8)
                    .strokeBorder(isSelected ? Color.thryvePrimaryContainer : Color.clear, lineWidth: 2)
            }
        }
        .buttonStyle(.plain)
    }

    // MARK: - Criterion 3: Repeat — Daily or Specific Days

    private var repeatSection: some View {
        VStack(alignment: .leading, spacing: Spacing.sm) {
            sectionLabel("REPEAT")
            Picker("Repeat", selection: $viewModel.repeatOption) {
                Text("Daily").tag(HabitRepeat.daily)
                Text("Specific Days").tag(HabitRepeat.specificDays)
            }
            .pickerStyle(.segmented)

            if viewModel.repeatOption == .specificDays {
                dayChipRow
            }
        }
    }

    private var dayChipRow: some View {
        HStack(spacing: Spacing.xs) {
            ForEach(DayOfWeek.allCases) { day in
                let isSelected = viewModel.selectedDays.contains(day)
                Button {
                    viewModel.toggleDay(day)
                } label: {
                    Text(day.shortLabel)
                        .font(.thryveLabelCaps)
                        .foregroundStyle(isSelected ? Color.thryveOnPrimaryContainer : Color.thryveOnSurfaceVariant)
                        .frame(width: 36, height: 36)
                        .background(isSelected ? Color.thryvePrimaryContainer : Color.thryveSurfaceContainer)
                        .clipShape(Circle())
                }
                .buttonStyle(.plain)
            }
        }
    }

    // MARK: - Criterion 4: Time of Day, regardless of Repeat

    private var timeOfDaySection: some View {
        VStack(alignment: .leading, spacing: Spacing.sm) {
            sectionLabel("TIME OF DAY")
            DatePicker("", selection: $viewModel.timeOfDay, displayedComponents: .hourAndMinute)
                .labelsHidden()
                .datePickerStyle(.compact)
                .tint(Color.thryvePrimaryContainer)
        }
    }

    // MARK: - Criterion 5: Reminders

    private var remindersSection: some View {
        VStack(alignment: .leading, spacing: Spacing.sm) {
            sectionLabel("REMINDERS")

            Toggle("Enable Notifications", isOn: $viewModel.remindersEnabled)
                .font(.thryveBodyMedium)
                .foregroundStyle(Color.thryveOnSurface)
                .tint(Color.thryvePrimaryContainer)

            Picker("Remind Me Before", selection: $viewModel.remindBeforeMinutes) {
                ForEach(REMIND_BEFORE_MINUTES_OPTIONS, id: \.self) { minutes in
                    Text(remindBeforeLabel(minutes)).tag(minutes)
                }
            }
            .disabled(!viewModel.isRemindBeforeEnabled)
            .opacity(viewModel.isRemindBeforeEnabled ? 1 : 0.4)
        }
    }

    private func remindBeforeLabel(_ minutes: Int) -> String {
        minutes < 60 ? "\(minutes) minutes" : "1 hour"
    }

    // MARK: - Criterion 7: save

    private var saveButton: some View {
        Button {
            Task {
                if let habit = await viewModel.save() {
                    onSaved(habit)
                    dismiss()
                }
            }
        } label: {
            if viewModel.isSaving {
                ProgressView().tint(Color.thryveOnPrimary)
                    .frame(maxWidth: .infinity, minHeight: 52)
            } else {
                Text("SAVE CHANGES")
                    .font(.thryveHeadlineMedium)
                    .tracking(1)
                    .frame(maxWidth: .infinity, minHeight: 52)
            }
        }
        .foregroundStyle(Color.thryveOnPrimary)
        .background(viewModel.canSave ? Color.thryvePrimaryContainer : Color.thryveSurfaceContainerHigh)
        .clipShape(RoundedRectangle(cornerRadius: 8))
        .disabled(!viewModel.canSave || viewModel.isSaving)
    }

    private func sectionLabel(_ text: String) -> some View {
        Text(text)
            .font(.thryveLabelCaps)
            .tracking(1)
            .foregroundStyle(Color.thryveOutline)
    }
}
