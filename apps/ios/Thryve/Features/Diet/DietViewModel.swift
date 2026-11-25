import Foundation

/// Story 18-04 — the Diet tab: any date's diet plan, today by default.
/// Only today will be loggable (18-05); every other date is read-only.
@Observable
@MainActor
final class DietViewModel {
    enum State: Equatable {
        case loading
        case loaded
        /// No plan has been set up at all.
        case noPlan
        /// A plan exists for this date but has no meals (a date plan left empty).
        case noMeals
        case failed(String)
    }

    /// Meal reminders cover today and the next six days.
    static let reminderDays = 7

    private let dietRepository: DietRepository
    private let reminderScheduler: MealReminderScheduler
    private let reminderSettings: MealReminderSettingsStore
    private let now: () -> Date
    private let calendar = Calendar.current

    private(set) var selectedDate: Date
    private(set) var day: DietDay?
    private(set) var rules: [String] = []
    private(set) var state: State = .loading
    private(set) var mealRemindersEnabled: Bool
    /// Story 18-05 — a failed log / clear / delete.
    private(set) var actionError: String?
    private(set) var isWriting = false

    init(
        dietRepository: DietRepository,
        reminderScheduler: MealReminderScheduler,
        reminderSettings: MealReminderSettingsStore,
        now: @escaping () -> Date = Date.init
    ) {
        self.dietRepository = dietRepository
        self.reminderScheduler = reminderScheduler
        self.reminderSettings = reminderSettings
        self.now = now
        self.selectedDate = Calendar.current.startOfDay(for: now())
        self.mealRemindersEnabled = reminderSettings.areMealRemindersEnabled
    }

    static let dateFormatter: DateFormatter = {
        let formatter = DateFormatter()
        formatter.dateFormat = "yyyy-MM-dd"
        formatter.locale = Locale(identifier: "en_US_POSIX")
        formatter.timeZone = .current
        return formatter
    }()

    private static let weekdayFormatter: DateFormatter = {
        let formatter = DateFormatter()
        formatter.dateFormat = "EEEE"
        formatter.locale = Locale(identifier: "en_US_POSIX")
        return formatter
    }()

    var today: Date { calendar.startOfDay(for: now()) }
    var selectedDateString: String { Self.dateFormatter.string(from: selectedDate) }
    var todayString: String { Self.dateFormatter.string(from: today) }
    var isToday: Bool { calendar.isDate(selectedDate, inSameDayAs: today) }
    var isFuture: Bool { selectedDate > today }
    /// Criterion 6 — only today can be logged.
    var isReadOnly: Bool { !isToday }
    var showsTodayButton: Bool { !isToday }

    /// "Today, Wed 25 Nov", "Tomorrow, Thu 26 Nov", "Yesterday, …" or "Fri 28 Nov".
    var dateTitle: String {
        let formatted = selectedDate.formatted(.dateTime.weekday(.abbreviated).day().month(.abbreviated))
        let offset = calendar.dateComponents([.day], from: today, to: selectedDate).day ?? 0
        switch offset {
        case 0: return "Today, \(formatted)"
        case 1: return "Tomorrow, \(formatted)"
        case -1: return "Yesterday, \(formatted)"
        default: return formatted
        }
    }

    /// Criterion 3 — where the plan comes from, when it isn't the default.
    var sourceLabel: String? {
        switch day?.source {
        case .weekday: return "\(Self.weekdayFormatter.string(from: selectedDate)) plan"
        case .date: return "Plan for this date"
        default: return nil
        }
    }

    /// Criterion 4 — on today, the next day's prep notes; on a future date,
    /// that date's own; nothing on a past date.
    var getReadyItems: [PrepNote] {
        guard let day else { return [] }
        if isToday { return day.nextDayPrep }
        if isFuture {
            return day.meals.compactMap { meal in
                meal.prepNote.map { PrepNote(time: meal.time, mealName: meal.name, prepNote: $0) }
            }
        }
        return []
    }

    var getReadyTitle: String { isToday ? "Get ready for tomorrow" : "Get ready" }

    func onAppear() async {
        async let rulesLoad: Void = loadRules()
        await load()
        await rulesLoad
        await rescheduleReminders()
    }

    func retry() async { await load() }

    func showPreviousDay() async { await select(calendar.date(byAdding: .day, value: -1, to: selectedDate) ?? selectedDate) }
    func showNextDay() async { await select(calendar.date(byAdding: .day, value: 1, to: selectedDate) ?? selectedDate) }
    func showToday() async { await select(today) }

    /// Criterion 7 — the toggle in the tab's menu.
    func setMealRemindersEnabled(_ enabled: Bool) async {
        reminderSettings.areMealRemindersEnabled = enabled
        mealRemindersEnabled = enabled
        if enabled {
            await rescheduleReminders()
        } else {
            await reminderScheduler.removeAll()
        }
    }

    // MARK: - Story 18-05 — logging (today only)

    func log(for meal: PlanMeal) -> MealLog? {
        day?.logs.first { $0.mealId == meal.id }
    }

    /// "3 of 6 meals logged".
    var loggedSummary: String? {
        guard let day, !day.meals.isEmpty, !isFuture else { return nil }
        return "\(day.loggedMealCount) of \(day.meals.count) meals logged"
    }

    /// Logs whose meal is no longer in this date's plan (the plan changed after logging).
    var orphanLogs: [MealLog] {
        guard let day else { return [] }
        let ids = Set(day.meals.map(\.id))
        return day.logs.filter { !ids.contains($0.mealId) }
    }

    func logAsPlanned(_ meal: PlanMeal, option: MealOption) async {
        await write { try await $0.logMealAsPlanned(date: $1, mealId: meal.id, optionLabel: option.label) }
    }

    func clearLog(_ meal: PlanMeal) async {
        await write { try await $0.clearMealLog(date: $1, mealId: meal.id) }
    }

    func deleteExtra(_ extra: ExtraLog) async {
        await write { try await $0.deleteExtra(date: $1, id: extra.id) }
    }

    /// The day returned by the "Log what I ate" / "Add extra" sheet.
    func apply(_ loggedDay: DietDay) {
        guard loggedDay.date == selectedDateString else { return }
        day = loggedDay
        state = loggedDay.meals.isEmpty ? .noMeals : .loaded
    }

    func dismissActionError() { actionError = nil }

    private func write(_ operation: (DietRepository, String) async throws -> DietDay) async {
        guard isToday, !isWriting else { return }
        isWriting = true
        defer { isWriting = false }
        do {
            apply(try await operation(dietRepository, selectedDateString))
            actionError = nil
        } catch {
            actionError = "Couldn't save that. Try again."
        }
    }

    private func select(_ date: Date) async {
        selectedDate = calendar.startOfDay(for: date)
        await load()
    }

    func load() async {
        state = .loading
        let requested = selectedDateString
        do {
            let loaded = try await dietRepository.fetchDay(date: requested)
            // A slower response for a date the user already left is dropped.
            guard requested == selectedDateString else { return }
            day = loaded
            if loaded.source == .none {
                state = .noPlan
            } else if loaded.meals.isEmpty {
                state = .noMeals
            } else {
                state = .loaded
            }
        } catch {
            guard requested == selectedDateString else { return }
            day = nil
            state = .failed("Couldn't load the diet plan.")
        }
    }

    private func loadRules() async {
        rules = (try? await dietRepository.fetchRules()) ?? []
    }

    /// Today and the next six days' meals → local reminders.
    private func rescheduleReminders() async {
        guard mealRemindersEnabled else { return }
        var days: [DietDay] = []
        for offset in 0..<Self.reminderDays {
            guard let date = calendar.date(byAdding: .day, value: offset, to: today) else { continue }
            if let loaded = try? await dietRepository.fetchDay(date: Self.dateFormatter.string(from: date)) {
                days.append(loaded)
            }
        }
        await reminderScheduler.resync(days)
    }
}
