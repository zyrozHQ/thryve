import Foundation

/// Story 18-02/18-04 — mirrors the backend's `GET /diet/days/:date`: one
/// date's effective diet plan (date > weekday > default).
struct DietDay: Equatable {
    let date: String
    let day: String
    let source: DietDaySource
    let meals: [PlanMeal]
    var plannedTotals: MacroTotals
    let nextDayPrep: [PrepNote]
    // Story 18-05 — what was eaten (always empty on a future date).
    var logs: [MealLog] = []
    var extras: [ExtraLog] = []
    var actualTotals: MacroTotals = .zero
    var loggedMealCount: Int = 0
}

extension DietDay: Decodable {
    private enum CodingKeys: String, CodingKey {
        case date, day, source, meals, plannedTotals, nextDayPrep, logs, extras, actualTotals, loggedMealCount
    }

    init(from decoder: Decoder) throws {
        let c = try decoder.container(keyedBy: CodingKeys.self)
        date = try c.decode(String.self, forKey: .date)
        day = try c.decode(String.self, forKey: .day)
        source = try c.decode(DietDaySource.self, forKey: .source)
        meals = try c.decode([PlanMeal].self, forKey: .meals)
        plannedTotals = try c.decode(MacroTotals.self, forKey: .plannedTotals)
        nextDayPrep = try c.decode([PrepNote].self, forKey: .nextDayPrep)
        logs = try c.decodeIfPresent([MealLog].self, forKey: .logs) ?? []
        extras = try c.decodeIfPresent([ExtraLog].self, forKey: .extras) ?? []
        actualTotals = try c.decodeIfPresent(MacroTotals.self, forKey: .actualTotals) ?? .zero
        loggedMealCount = try c.decodeIfPresent(Int.self, forKey: .loggedMealCount) ?? 0
    }
}

enum DietDaySource: String, Decodable, Equatable {
    case defaultPlan = "default"
    case weekday
    case date
    case none
}

struct PlanMeal: Decodable, Equatable, Identifiable {
    let id: String
    /// "HH:mm", 24-hour.
    let time: String
    let name: String
    let options: [MealOption]
    let prepNote: String?
}

/// One way to eat a meal ("Vegetarian: 2 pesarattu, curd").
struct MealOption: Decodable, Equatable, Hashable {
    let label: String
    let description: String
    let kcal: Double
    let protein: Double
    let carbs: Double
    let fat: Double
}

struct MacroTotals: Decodable, Equatable {
    let kcal: Double
    let protein: Double
    let carbs: Double
    let fat: Double

    static let zero = MacroTotals(kcal: 0, protein: 0, carbs: 0, fat: 0)
}

/// A prep note from a meal ("Soak black chana tonight").
struct PrepNote: Decodable, Equatable, Hashable {
    let time: String
    let mealName: String
    let prepNote: String
}

/// `GET /diet/rules`.
struct DietRulesResponse: Decodable {
    let rules: [String]
}

// MARK: - Story 18-05 — food logging

/// One typed food, as the on-device model reads it ("2 dosa" → dosa, 2).
struct FoodItemInput: Codable, Equatable, Hashable {
    var food: String
    var amount: Double
    var unit: String?
}

struct Nutrients: Decodable, Equatable, Hashable {
    let kcal: Double
    let protein: Double
    let carbs: Double
    let fat: Double
    let fibre: Double
}

enum FoodMatchStatus: String, Decodable, Equatable {
    case matched
    case unknown
}

/// `POST /diet/calculate`'s per-item result.
struct CalculatedItem: Decodable, Equatable {
    let input: FoodItemInput
    let status: FoodMatchStatus
    let reason: String?
    let foodName: String?
    let unit: String?
    let grams: Double?
    let nutrients: Nutrients?
}

struct CalculateResult: Decodable, Equatable {
    let items: [CalculatedItem]
    let totals: Nutrients
}

/// A logged item with its numbers worked out by the backend on read.
struct LoggedItem: Decodable, Equatable, Hashable {
    let food: String
    let amount: Double
    let unit: String?
    let status: FoodMatchStatus
    let foodName: String?
    let grams: Double?
    let nutrients: Nutrients?
}

enum MealLogKind: String, Decodable, Equatable {
    case asPlanned = "as_planned"
    case items
}

struct MealLog: Decodable, Equatable {
    let mealId: String
    let mealName: String
    let mealTime: String
    let kind: MealLogKind
    let optionLabel: String?
    let items: [LoggedItem]
    let rawText: String?
    let totals: MacroTotals
}

struct ExtraLog: Decodable, Equatable, Identifiable {
    let id: String
    let items: [LoggedItem]
    let rawText: String?
    let totals: MacroTotals
}

struct FoodServing: Decodable, Equatable, Hashable {
    let unit: String
    let grams: Double
}

/// A food from the table, for the review screen's search.
struct FoodSummary: Decodable, Equatable, Identifiable, Hashable {
    let id: String
    let name: String
    let servings: [FoodServing]
    let defaultServing: String?
}

struct LogMealRequest: Encodable {
    let kind: String
    var optionLabel: String?
    var items: [FoodItemInput]?
    var rawText: String?
}

struct FoodItemsRequest: Encodable {
    let items: [FoodItemInput]
    var rawText: String?
}
