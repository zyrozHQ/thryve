import Foundation

/// Story 18-02/18-04 — mirrors the backend's `GET /diet/days/:date`: one
/// date's effective diet plan (date > weekday > default).
struct DietDay: Decodable, Equatable {
    let date: String
    let day: String
    let source: DietDaySource
    let meals: [PlanMeal]
    let plannedTotals: MacroTotals
    let nextDayPrep: [PrepNote]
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
