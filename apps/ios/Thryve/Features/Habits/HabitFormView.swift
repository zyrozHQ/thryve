import SwiftUI

/// Edit Existing (`docs/spec/idea.md`) — shared by create mode (Story
/// 03-01) and edit mode (Story 03-02/03-03, `viewModel.isEditMode`).
/// DELETE HABIT (Story 03-03) renders only in edit mode, behind a
/// confirmation alert — an irreversible, full removal of the habit and
/// its history (`docs/spec/spec.md#08`).
struct HabitFormView: View {
    @Bindable var viewModel: HabitFormViewModel
    let onSaved: (Habit) -> Void
    /// nil in create mode — there's no habit to delete yet.
    var onDeleted: (() -> Void)?
    @Environment(\.dismiss) private var dismiss
    @State private var isShowingDeleteConfirmation = false

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: Spacing.lg) {
                nameField
                noteAndGroup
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

                // Criterion 6 (03-01) / Criterion 1 (03-03): DELETE HABIT
                // renders only in edit mode — never in create mode, where
                // there's no habit yet to delete.
                if viewModel.isEditMode {
                    deleteButton
                }
            }
            .padding(Spacing.containerMargin)
        }
        .background(Color.thryveSurface)
        .navigationTitle(viewModel.isEditMode ? "Edit Habit" : "New Habit")
        .navigationBarTitleDisplayMode(.inline)
        .task { await viewModel.loadNotificationPermission() }
        // Criteria 2/4: shows a confirmation prompt before deleting;
        // canceling leaves the habit untouched (the alert just dismisses).
        .alert("Delete Habit?", isPresented: $isShowingDeleteConfirmation) {
            Button("Delete", role: .destructive) {
                Task {
                    if await viewModel.delete() {
                        onDeleted?()
                        dismiss()
                    }
                }
            }
            Button("Cancel", role: .cancel) {}
        } message: {
            Text("This permanently deletes \"\(viewModel.name)\" and all its history. This can't be undone.")
        }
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

    // MARK: - Story 19-01: note and group

    private var noteAndGroup: some View {
        VStack(alignment: .leading, spacing: Spacing.sm) {
            sectionLabel("NOTE")
            TextField("", text: $viewModel.note, prompt: Text("e.g. 3.5 L, with lunch").foregroundStyle(Color.thryveOutline))
                .font(.thryveBodyLarge)
                .foregroundStyle(Color.thryveOnSurface)
                .padding(Spacing.md)
                .background(Color.thryveSurfaceContainer)
                .clipShape(RoundedRectangle(cornerRadius: 8))
            sectionLabel("GROUP")
            Picker("Group", selection: $viewModel.group) {
                ForEach(HabitGroup.allCases) { group in
                    Text(group.title).tag(group)
                }
            }
            .pickerStyle(.segmented)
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
                Text("One time").tag(HabitRepeat.once)
            }
            .pickerStyle(.segmented)

            if viewModel.repeatOption == .specificDays {
                dayChipRow
            }
            // Story 17-03 — a One time habit is due on this date only.
            if viewModel.repeatOption == .once {
                DatePicker("Date", selection: $viewModel.oneTimeDate, in: viewModel.earliestOneTimeDate..., displayedComponents: .date)
                    .font(.thryveBodyMedium)
                    .foregroundStyle(Color.thryveOnSurface)
                    .tint(Color.thryvePrimaryContainer)
            }
            // Story 17-04 — turn a one-time habit into a routine.
            if viewModel.canMakeRecurring {
                Button {
                    viewModel.makeRecurring()
                } label: {
                    Label("MAKE IT RECURRING", systemImage: "repeat")
                        .font(.thryveLabelCaps)
                        .foregroundStyle(Color.thryvePrimaryFixedDim)
                }
                .buttonStyle(.plain)
                .padding(.top, Spacing.xs)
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
                // Story 10-01, Criterion 5 — turning it on asks iOS for
                // permission the first time.
                .onChange(of: viewModel.remindersEnabled) {
                    Task { await viewModel.remindersEnabledChanged() }
                }

            if viewModel.showsNotificationsDeniedWarning {
                Text("Notifications are off for Thryve, so this reminder won't appear. Turn them on in Settings → Notifications.")
                    .font(.thryveBodyMedium)
                    .foregroundStyle(Color.thryveOnSurfaceVariant)
            }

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

    // MARK: - Criteria 1-3 (03-03): DELETE HABIT — edit mode only, behind confirmation

    private var deleteButton: some View {
        VStack(spacing: Spacing.sm) {
            if let error = viewModel.deleteErrorMessage {
                Text(error)
                    .font(.thryveBodyMedium)
                    .foregroundStyle(.red)
            }

            Button {
                isShowingDeleteConfirmation = true
            } label: {
                if viewModel.isDeleting {
                    ProgressView().tint(.red)
                        .frame(maxWidth: .infinity, minHeight: 52)
                } else {
                    Text("DELETE HABIT")
                        .font(.thryveHeadlineMedium)
                        .tracking(1)
                        .frame(maxWidth: .infinity, minHeight: 52)
                }
            }
            .foregroundStyle(.red)
            .overlay {
                RoundedRectangle(cornerRadius: 8).strokeBorder(.red, lineWidth: 1)
            }
            .disabled(viewModel.isDeleting)
        }
    }

    private func sectionLabel(_ text: String) -> some View {
        Text(text)
            .font(.thryveLabelCaps)
            .tracking(1)
            .foregroundStyle(Color.thryveOutline)
    }
}
