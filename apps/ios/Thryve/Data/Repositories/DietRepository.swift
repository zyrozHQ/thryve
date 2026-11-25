import Foundation

/// Story 18-04/18-05 — the diet plan (read-only on the phone; it's written
/// by the admin app and the coach skill) and today's food log.
protocol DietRepository {
    /// The effective plan for a date ("YYYY-MM-DD") — past, today or future —
    /// with what was logged.
    func fetchDay(date: String) async throws -> DietDay
    func fetchRules() async throws -> [String]

    // Story 18-05 — logging. The backend accepts only today (409 otherwise);
    // every write returns the whole day.
    func calculate(_ items: [FoodItemInput]) async throws -> CalculateResult
    func logMealAsPlanned(date: String, mealId: String, optionLabel: String) async throws -> DietDay
    func logMealItems(date: String, mealId: String, items: [FoodItemInput], rawText: String?) async throws -> DietDay
    func clearMealLog(date: String, mealId: String) async throws -> DietDay
    func addExtra(date: String, items: [FoodItemInput], rawText: String?) async throws -> DietDay
    func deleteExtra(date: String, id: String) async throws -> DietDay
    func searchFoods(_ query: String) async throws -> [FoodSummary]
}

struct APIDietRepository: DietRepository {
    let apiClient: APIClient

    func fetchDay(date: String) async throws -> DietDay {
        let response: APIResponse<DietDay> = try await apiClient.send(.dietDay(date: date))
        return response.data
    }

    func fetchRules() async throws -> [String] {
        let response: APIResponse<DietRulesResponse> = try await apiClient.send(.dietRules)
        return response.data.rules
    }

    func calculate(_ items: [FoodItemInput]) async throws -> CalculateResult {
        let response: APIResponse<CalculateResult> = try await apiClient.send(try .calculateFood(FoodItemsRequest(items: items)))
        return response.data
    }

    func logMealAsPlanned(date: String, mealId: String, optionLabel: String) async throws -> DietDay {
        let request = LogMealRequest(kind: "as_planned", optionLabel: optionLabel)
        let response: APIResponse<DietDay> = try await apiClient.send(try .logDietMeal(date: date, mealId: mealId, request))
        return response.data
    }

    func logMealItems(date: String, mealId: String, items: [FoodItemInput], rawText: String?) async throws -> DietDay {
        let request = LogMealRequest(kind: "items", items: items, rawText: rawText)
        let response: APIResponse<DietDay> = try await apiClient.send(try .logDietMeal(date: date, mealId: mealId, request))
        return response.data
    }

    func clearMealLog(date: String, mealId: String) async throws -> DietDay {
        let response: APIResponse<DietDay> = try await apiClient.send(.clearDietMealLog(date: date, mealId: mealId))
        return response.data
    }

    func addExtra(date: String, items: [FoodItemInput], rawText: String?) async throws -> DietDay {
        let response: APIResponse<DietDay> = try await apiClient.send(try .addDietExtra(date: date, FoodItemsRequest(items: items, rawText: rawText)))
        return response.data
    }

    func deleteExtra(date: String, id: String) async throws -> DietDay {
        let response: APIResponse<DietDay> = try await apiClient.send(.deleteDietExtra(date: date, id: id))
        return response.data
    }

    func searchFoods(_ query: String) async throws -> [FoodSummary] {
        let response: APIResponse<[FoodSummary]> = try await apiClient.send(.searchFoods(query))
        return response.data
    }
}
