import Foundation
@testable import Thryve

/// Story 18-04 — in-memory `DietRepository` for the Diet tab's tests.
final class FakeDietRepository: DietRepository {
    var daysByDate: [String: DietDay] = [:]
    var rules: [String] = []
    var shouldThrowOnDay = false
    private(set) var requestedDates: [String] = []

    func fetchDay(date: String) async throws -> DietDay {
        requestedDates.append(date)
        if shouldThrowOnDay { throw APIClientError.invalidResponse }
        return daysByDate[date] ?? DietDay(date: date, day: "mon", source: .none, meals: [], plannedTotals: .zero, nextDayPrep: [])
    }

    func fetchRules() async throws -> [String] { rules }
}

/// Records what the Diet tab asked to schedule.
final class FakeMealReminderScheduler: MealReminderScheduler {
    private(set) var resyncedDays: [[DietDay]] = []
    private(set) var removeAllCount = 0

    func resync(_ days: [DietDay]) async { resyncedDays.append(days) }
    func removeAll() async { removeAllCount += 1 }
}

final class FakeMealReminderSettingsStore: MealReminderSettingsStore {
    var areMealRemindersEnabled: Bool
    init(enabled: Bool = true) { areMealRemindersEnabled = enabled }
}

enum DietFixtures {
    static func option(_ label: String = "Vegetarian", _ description: String = "2 pesarattu, curd", kcal: Double = 430, protein: Double = 25) -> MealOption {
        MealOption(label: label, description: description, kcal: kcal, protein: protein, carbs: 40, fat: 10)
    }

    static func meal(_ id: String, _ time: String, _ name: String, prep: String? = nil, options: [MealOption]? = nil) -> PlanMeal {
        PlanMeal(id: id, time: time, name: name, options: options ?? [option()], prepNote: prep)
    }

    static func day(_ date: String, source: DietDaySource = .defaultPlan, meals: [PlanMeal] = [], nextDayPrep: [PrepNote] = []) -> DietDay {
        DietDay(
            date: date,
            day: "wed",
            source: source,
            meals: meals,
            plannedTotals: MacroTotals(kcal: meals.reduce(0) { $0 + ($1.options.first?.kcal ?? 0) }, protein: 0, carbs: 0, fat: 0),
            nextDayPrep: nextDayPrep
        )
    }
}
