import Foundation
@testable import Thryve

/// Story 18-04/18-05 — in-memory `DietRepository` for the Diet tab's tests.
final class FakeDietRepository: DietRepository {
    var daysByDate: [String: DietDay] = [:]
    var rules: [String] = []
    var shouldThrowOnDay = false
    var shouldThrowOnWrite = false
    private(set) var requestedDates: [String] = []

    // 18-05 — what the tab asked to write.
    private(set) var loggedAsPlanned: [(date: String, mealId: String, option: String)] = []
    private(set) var loggedItems: [(date: String, mealId: String, items: [FoodItemInput], rawText: String?)] = []
    private(set) var clearedMeals: [String] = []
    private(set) var addedExtras: [(items: [FoodItemInput], rawText: String?)] = []
    private(set) var deletedExtras: [String] = []
    private(set) var calculateCalls: [[FoodItemInput]] = []
    /// The day every write returns.
    var dayAfterWrite: DietDay?
    /// Food name (lower-cased) → grams/kcal/protein per amount of 1, for `calculate`.
    var foodTable: [String: (name: String, grams: Double, kcal: Double, protein: Double)] = [:]
    var searchResults: [FoodSummary] = []

    func fetchDay(date: String) async throws -> DietDay {
        requestedDates.append(date)
        if shouldThrowOnDay { throw APIClientError.invalidResponse }
        return daysByDate[date] ?? DietDay(date: date, day: "mon", source: .none, meals: [], plannedTotals: .zero, nextDayPrep: [])
    }

    func fetchRules() async throws -> [String] { rules }

    func calculate(_ items: [FoodItemInput]) async throws -> CalculateResult {
        calculateCalls.append(items)
        let calculated = items.map { item -> CalculatedItem in
            guard let food = foodTable[item.food.lowercased()] else {
                return CalculatedItem(input: item, status: .unknown, reason: "food", foodName: nil, unit: nil, grams: nil, nutrients: nil)
            }
            return CalculatedItem(
                input: item,
                status: .matched,
                reason: nil,
                foodName: food.name,
                unit: item.unit ?? "piece",
                grams: food.grams * item.amount,
                nutrients: Nutrients(kcal: food.kcal * item.amount, protein: food.protein * item.amount, carbs: 0, fat: 0, fibre: 0)
            )
        }
        let kcal = calculated.compactMap(\.nutrients?.kcal).reduce(0, +)
        let protein = calculated.compactMap(\.nutrients?.protein).reduce(0, +)
        return CalculateResult(items: calculated, totals: Nutrients(kcal: kcal, protein: protein, carbs: 0, fat: 0, fibre: 0))
    }

    func logMealAsPlanned(date: String, mealId: String, optionLabel: String) async throws -> DietDay {
        if shouldThrowOnWrite { throw APIClientError.invalidResponse }
        loggedAsPlanned.append((date, mealId, optionLabel))
        return try written(date)
    }

    func logMealItems(date: String, mealId: String, items: [FoodItemInput], rawText: String?) async throws -> DietDay {
        if shouldThrowOnWrite { throw APIClientError.invalidResponse }
        loggedItems.append((date, mealId, items, rawText))
        return try written(date)
    }

    func clearMealLog(date: String, mealId: String) async throws -> DietDay {
        if shouldThrowOnWrite { throw APIClientError.invalidResponse }
        clearedMeals.append(mealId)
        return try written(date)
    }

    func addExtra(date: String, items: [FoodItemInput], rawText: String?) async throws -> DietDay {
        if shouldThrowOnWrite { throw APIClientError.invalidResponse }
        addedExtras.append((items, rawText))
        return try written(date)
    }

    func deleteExtra(date: String, id: String) async throws -> DietDay {
        if shouldThrowOnWrite { throw APIClientError.invalidResponse }
        deletedExtras.append(id)
        return try written(date)
    }

    func searchFoods(_ query: String) async throws -> [FoodSummary] { searchResults }

    private func written(_ date: String) throws -> DietDay {
        dayAfterWrite ?? daysByDate[date] ?? DietDay(date: date, day: "wed", source: .defaultPlan, meals: [], plannedTotals: .zero, nextDayPrep: [])
    }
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

/// Story 18-05 — stands in for Apple's on-device model.
final class FakeFoodParser: FoodParser {
    var isAvailable = true
    var itemsToReturn: [FoodItemInput] = []
    var shouldThrow = false
    private(set) var parsedTexts: [String] = []

    func parse(_ text: String) async throws -> [FoodItemInput] {
        parsedTexts.append(text)
        if shouldThrow { throw APIClientError.invalidResponse }
        return itemsToReturn
    }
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
