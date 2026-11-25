import Foundation
#if canImport(FoundationModels)
import FoundationModels
#endif

/// Story 18-05 — turns "I ate 2 egg whites and 2 whole eggs with 2 dosa and
/// sambar" into a list of foods and amounts. It never estimates nutrition:
/// the backend's food table does all the numbers.
protocol FoodParser {
    /// False when the on-device model can't be used (Apple Intelligence off,
    /// unsupported device, iOS below 26) — the review screen then opens empty
    /// with food search instead.
    var isAvailable: Bool { get }
    func parse(_ text: String) async throws -> [FoodItemInput]
}

/// Apple's on-device model (Foundation Models framework, iOS 26+). Free,
/// offline, private. Guided generation returns the fixed structure below,
/// not prose.
final class OnDeviceFoodParser: FoodParser {
    var isAvailable: Bool {
        #if canImport(FoundationModels)
        if #available(iOS 26.0, *) {
            if case .available = SystemLanguageModel.default.availability { return true }
        }
        #endif
        return false
    }

    func parse(_ text: String) async throws -> [FoodItemInput] {
        #if canImport(FoundationModels)
        if #available(iOS 26.0, *) {
            let session = LanguageModelSession(instructions: Self.instructions)
            let response = try await session.respond(to: text, generating: GeneratedFoodList.self)
            let items = response.content.items.compactMap { item -> FoodItemInput? in
                let food = item.food.trimmingCharacters(in: .whitespacesAndNewlines)
                guard !food.isEmpty else { return nil }
                let unit = item.unit.trimmingCharacters(in: .whitespacesAndNewlines)
                return FoodItemInput(food: food, amount: item.amount > 0 ? item.amount : 1, unit: unit.isEmpty ? nil : unit)
            }
            debugLog("[FoodParser] \(items.count) item(s) from \"\(text)\"")
            return items
        }
        #endif
        return []
    }

    static let instructions = """
    You read what a person in India says they ate or drank and list each food or drink separately.
    Use the food's plain name without the amount (for example "egg white", "whole egg", "dosa", "idli", "sambar", "rice", "chicken curry").
    Amount is the number said ("2 dosa" is 2; "half a cup" is 0.5); use 1 when no amount is said.
    Unit is only a unit that was said (g, ml, cup, bowl, glass, plate, piece, tablespoon); otherwise leave it empty.
    Never guess calories or nutrition.
    """
}

#if canImport(FoundationModels)
@available(iOS 26.0, *)
@Generable
struct GeneratedFoodList {
    @Guide(description: "Each food or drink mentioned, in the order mentioned")
    var items: [GeneratedFood]
}

@available(iOS 26.0, *)
@Generable
struct GeneratedFood {
    @Guide(description: "The food or drink name only, without the amount, e.g. egg white, dosa, sambar")
    var food: String

    @Guide(description: "How many or how much was eaten; 1 when no amount is said")
    var amount: Double

    @Guide(description: "The unit if one was said (g, ml, cup, bowl, glass, plate, piece, tablespoon), otherwise an empty string")
    var unit: String
}
#endif
