import Foundation

/// The Edit Existing form (`docs/spec/idea.md`) — **create mode only** for
/// now (Story 03-01). Story 03-02 will extend this same view/view model to
/// also pre-fill from and `PATCH` an existing habit; nothing here is named
/// "Create"-specific so that extension doesn't require a rename.
@Observable
@MainActor
final class HabitFormViewModel {
    private let habitRepository: HabitRepository

    var name = ""
    // Criterion 2: single-select, explicit pick — pre-selecting the first
    // option (rather than requiring an initial empty state) matches how
    // `repeat`/`icon` are both backend-required enums with no "unset" value.
    var icon: HabitIcon = .waterDrop
    var repeatOption: HabitRepeat = .daily
    var selectedDays: Set<DayOfWeek> = []
    var timeOfDay = HabitFormViewModel.defaultTimeOfDay
    var remindersEnabled = false
    var remindBeforeMinutes = 10

    private(set) var isSaving = false
    private(set) var saveErrorMessage: String?

    init(habitRepository: HabitRepository) {
        self.habitRepository = habitRepository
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

    // MARK: - Criterion 3: Specific Days needs ≥1 day before save

    var canSave: Bool {
        let hasName = !name.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
        let hasValidSchedule = repeatOption == .daily || !selectedDays.isEmpty
        return hasName && hasValidSchedule
    }

    // MARK: - Criterion 5: Remind Me Before disables when notifications are off

    var isRemindBeforeEnabled: Bool { remindersEnabled }

    func toggleDay(_ day: DayOfWeek) {
        if selectedDays.contains(day) {
            selectedDays.remove(day)
        } else {
            selectedDays.insert(day)
        }
    }

    // MARK: - Criterion 7: create + save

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
            return try await habitRepository.createHabit(request)
        } catch {
            saveErrorMessage = (error as? LocalizedError)?.errorDescription ?? "Failed to save this habit."
            return nil
        }
    }
}
