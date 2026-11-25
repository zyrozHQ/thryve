import Foundation

/// The Edit Existing form (`docs/spec/idea.md`) — shared by create mode
/// (Story 03-01) and edit mode (Story 03-02, `existingHabit` non-nil,
/// pre-filled, saves via `PATCH` instead of `POST`).
@Observable
@MainActor
final class HabitFormViewModel {
    private let habitRepository: HabitRepository
    private let reminderScheduler: HabitReminderScheduler
    private let notificationPermissionRepository: NotificationPermissionRepository
    private let existingHabit: Habit?

    var name: String
    // Criterion 2: single-select, explicit pick — pre-selecting the first
    // option in create mode (rather than requiring an initial empty state)
    // matches how `repeat`/`icon` are both backend-required enums with no
    // "unset" value.
    var icon: HabitIcon
    var repeatOption: HabitRepeat
    var selectedDays: Set<DayOfWeek>
    /// Story 17-03 — the date of a One time habit (today or later for a new one).
    var oneTimeDate: Date
    var timeOfDay: Date
    var remindersEnabled: Bool
    var remindBeforeMinutes: Int
    /// Story 19-01.
    var note: String
    var group: HabitGroup

    private(set) var isSaving = false
    private(set) var saveErrorMessage: String?
    private(set) var isDeleting = false
    private(set) var deleteErrorMessage: String?
    /// Story 10-01 — `nil` until `loadNotificationPermission()` runs.
    private(set) var notificationPermissionStatus: NotificationPermissionStatus?

    /// Story 03-02, Criterion 1: nil → blank create-mode form; non-nil →
    /// pre-filled edit-mode form.
    var isEditMode: Bool { existingHabit != nil }

    init(
        habitRepository: HabitRepository,
        reminderScheduler: HabitReminderScheduler,
        notificationPermissionRepository: NotificationPermissionRepository,
        existingHabit: Habit? = nil
    ) {
        self.habitRepository = habitRepository
        self.reminderScheduler = reminderScheduler
        self.notificationPermissionRepository = notificationPermissionRepository
        self.existingHabit = existingHabit

        if let habit = existingHabit {
            name = habit.name
            icon = habit.icon
            repeatOption = habit.repeat
            selectedDays = Set(habit.selectedDays ?? [])
            oneTimeDate = habit.date.flatMap { Self.dateFormatter.date(from: $0) } ?? Calendar.current.startOfDay(for: Date())
            timeOfDay = Self.timeOfDayFormatter.date(from: habit.timeOfDay) ?? Self.defaultTimeOfDay
            remindersEnabled = habit.remindersEnabled
            remindBeforeMinutes = habit.remindBeforeMinutes
            note = habit.note ?? ""
            group = habit.displayGroup
        } else {
            name = ""
            icon = .waterDrop
            repeatOption = .daily
            selectedDays = []
            oneTimeDate = Calendar.current.startOfDay(for: Date())
            timeOfDay = HabitFormViewModel.defaultTimeOfDay
            remindersEnabled = false
            remindBeforeMinutes = 10
            note = ""
            group = .daily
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

    private static let dateFormatter: DateFormatter = {
        let formatter = DateFormatter()
        formatter.dateFormat = "yyyy-MM-dd"
        formatter.locale = Locale(identifier: "en_US_POSIX")
        formatter.timeZone = .current
        return formatter
    }()

    /// Story 17-03 — the earliest date the picker offers: today, or an
    /// existing one-time habit's own (possibly past) date.
    var earliestOneTimeDate: Date {
        let today = Calendar.current.startOfDay(for: Date())
        guard let existingHabit, existingHabit.repeat == .once,
              let existing = existingHabit.date.flatMap({ Self.dateFormatter.date(from: $0) }) else { return today }
        return min(existing, today)
    }

    // MARK: - Story 17-04: make a one-time habit recurring

    /// Offered on an existing one-time habit while it's still One time.
    var canMakeRecurring: Bool {
        existingHabit?.repeat == .once && repeatOption == .once
    }

    /// Switches the schedule to Daily (changeable to Specific Days before
    /// saving). Saving drops the date server side; the habit then starts a
    /// normal streak, and its earlier completion is kept.
    func makeRecurring() {
        repeatOption = .daily
    }

    // MARK: - Criterion 3 (03-01) / Criterion 2 (03-02): Specific Days needs ≥1 day before save

    var canSave: Bool {
        let hasName = !name.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
        let hasValidSchedule = repeatOption != .specificDays || !selectedDays.isEmpty
        return hasName && hasValidSchedule
    }

    // MARK: - Criterion 5 (03-01): Remind Me Before disables when notifications are off

    var isRemindBeforeEnabled: Bool { remindersEnabled }

    // MARK: - Story 10-01, Criterion 5: notification permission

    /// Reminders are on but iOS won't deliver them — the form says so and
    /// points to Settings → Notifications.
    var showsNotificationsDeniedWarning: Bool {
        remindersEnabled && notificationPermissionStatus == .denied
    }

    func loadNotificationPermission() async {
        notificationPermissionStatus = await notificationPermissionRepository.currentStatus()
    }

    /// Called when the Enable Notifications toggle changes. Turning it on is
    /// what asks iOS for permission the first time — never on turning it
    /// off, and never again once iOS has answered (it won't re-prompt).
    func remindersEnabledChanged() async {
        guard remindersEnabled, notificationPermissionStatus == .notDetermined else { return }
        notificationPermissionStatus = await notificationPermissionRepository.requestPermission()
    }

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
            remindBeforeMinutes: remindBeforeMinutes,
            date: repeatOption == .once ? Self.dateFormatter.string(from: oneTimeDate) : nil,
            note: note.trimmingCharacters(in: .whitespacesAndNewlines),
            group: group
        )

        do {
            let saved = if let existingHabit {
                try await habitRepository.updateHabit(id: existingHabit.id, request)
            } else {
                try await habitRepository.createHabit(request)
            }
            // Story 10-01, Criterion 4 — from what the server saved, so the
            // reminder matches the stored habit exactly.
            await reminderScheduler.schedule(for: saved)
            return saved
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
            await reminderScheduler.removeReminders(forHabitId: existingHabit.id)
            return true
        } catch {
            deleteErrorMessage = (error as? LocalizedError)?.errorDescription ?? "Failed to delete this habit."
            return false
        }
    }
}
