import Foundation

/// The Edit Existing form (`docs/spec/idea.md`) — shared by create mode
/// (Story 03-01) and edit mode (Story 03-02, `existingHabit` non-nil,
/// pre-filled, saves via `PATCH` instead of `POST`).
@Observable
@MainActor
final class HabitFormViewModel {
    private let habitRepository: HabitRepository
    private let existingHabit: Habit?

    var name: String
    // Criterion 2: single-select, explicit pick — pre-selecting the first
    // option in create mode (rather than requiring an initial empty state)
    // matches how `repeat`/`icon` are both backend-required enums with no
    // "unset" value.
    var icon: HabitIcon
    var repeatOption: HabitRepeat
    var selectedDays: Set<DayOfWeek>
    var timeOfDay: Date
    var remindersEnabled: Bool
    var remindBeforeMinutes: Int

    private(set) var isSaving = false
    private(set) var saveErrorMessage: String?
    private(set) var isDeleting = false
    private(set) var deleteErrorMessage: String?

    /// Story 03-02, Criterion 1: nil → blank create-mode form; non-nil →
    /// pre-filled edit-mode form.
    var isEditMode: Bool { existingHabit != nil }

    init(habitRepository: HabitRepository, existingHabit: Habit? = nil) {
        self.habitRepository = habitRepository
        self.existingHabit = existingHabit

        if let habit = existingHabit {
            name = habit.name
            icon = habit.icon
            repeatOption = habit.repeat
            selectedDays = Set(habit.selectedDays ?? [])
            timeOfDay = Self.timeOfDayFormatter.date(from: habit.timeOfDay) ?? Self.defaultTimeOfDay
            remindersEnabled = habit.remindersEnabled
            remindBeforeMinutes = habit.remindBeforeMinutes
        } else {
            name = ""
            icon = .waterDrop
            repeatOption = .daily
            selectedDays = []
            timeOfDay = HabitFormViewModel.defaultTimeOfDay
            remindersEnabled = false
            remindBeforeMinutes = 10
        }
    }

    private static var defaultTimeOfDay: Date {
        Calendar.current.date(bySettingHour: 8, minute: 0, second: 0, of: Date()) ?? Date()
    }

    private static let timeOfDayFormatter: DateFormatter = {
        let formatter = DateFormatter()
        formatter.dateFormat = "HH:mm"
        formatter.locale = Locale(identifier: "en_US_POSIX")
        formatter.timeZone = .current
        return formatter
    }()

    // MARK: - Criterion 3 (03-01) / Criterion 2 (03-02): Specific Days needs ≥1 day before save

    var canSave: Bool {
        let hasName = !name.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
        let hasValidSchedule = repeatOption == .daily || !selectedDays.isEmpty
        return hasName && hasValidSchedule
    }

    // MARK: - Criterion 5 (03-01): Remind Me Before disables when notifications are off

    var isRemindBeforeEnabled: Bool { remindersEnabled }

    func toggleDay(_ day: DayOfWeek) {
        if selectedDays.contains(day) {
            selectedDays.remove(day)
        } else {
            selectedDays.insert(day)
        }
    }

    // MARK: - Criterion 7 (03-01) / Criteria 2-3 (03-02): create or update + save

    func save() async -> Habit? {
        guard canSave else { return nil }
        isSaving = true
        saveErrorMessage = nil
        defer { isSaving = false }

        // A Daily habit needs no day selection at all — never send stale
        // days left over from a prior Specific Days selection.
        let daysToSend: [DayOfWeek]? = repeatOption == .specificDays
            ? DayOfWeek.allCases.filter { selectedDays.contains($0) }
            : nil

        let request = CreateHabitRequest(
            name: name.trimmingCharacters(in: .whitespacesAndNewlines),
            icon: icon,
            repeat: repeatOption,
            selectedDays: daysToSend,
            timeOfDay: Self.timeOfDayFormatter.string(from: timeOfDay),
            remindersEnabled: remindersEnabled,
            remindBeforeMinutes: remindBeforeMinutes
        )

        do {
            if let existingHabit {
                return try await habitRepository.updateHabit(id: existingHabit.id, request)
            } else {
                return try await habitRepository.createHabit(request)
            }
        } catch {
            saveErrorMessage = (error as? LocalizedError)?.errorDescription ?? "Failed to save this habit."
            return nil
        }
    }

    // MARK: - Story 03-03, Criteria 2-3: delete (edit mode only — the
    // confirmation prompt itself lives in `HabitFormView`, this just
    // performs the deletion once the user has already confirmed)

    func delete() async -> Bool {
        guard let existingHabit else { return false }
        isDeleting = true
        deleteErrorMessage = nil
        defer { isDeleting = false }
        do {
            try await habitRepository.deleteHabit(id: existingHabit.id)
            return true
        } catch {
            deleteErrorMessage = (error as? LocalizedError)?.errorDescription ?? "Failed to delete this habit."
            return false
        }
    }
}
