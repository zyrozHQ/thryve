import Foundation

/// Story 18-05 — the "Log what I ate" / "Add extra" sheet: type or dictate a
/// sentence, the on-device model reads it into items, the backend totals
/// them from its food table, the owner reviews (amounts, units, remove,
/// pick the right food) and saves. Without the model the review opens empty
/// with food search.
@Observable
@MainActor
final class FoodLogViewModel {
    enum Target: Equatable {
        case meal(id: String, name: String)
        case extra
    }

    let target: Target
    private let date: String
    private let parser: FoodParser
    private let dietRepository: DietRepository
    private let onSaved: (DietDay) -> Void

    var text = ""
    private(set) var items: [CalculatedItem] = []
    private(set) var totals = Nutrients(kcal: 0, protein: 0, carbs: 0, fat: 0, fibre: 0)
    private(set) var isReading = false
    private(set) var isSaving = false
    private(set) var isReviewing: Bool
    private(set) var message: String?
    var searchQuery = ""
    private(set) var searchResults: [FoodSummary] = []

    init(target: Target, date: String, parser: FoodParser, dietRepository: DietRepository, onSaved: @escaping (DietDay) -> Void) {
        self.target = target
        self.date = date
        self.parser = parser
        self.dietRepository = dietRepository
        self.onSaved = onSaved
        // Criterion 7 — no model: straight to an empty review with search.
        self.isReviewing = !parser.isAvailable
    }

    var usesManualEntry: Bool { !parser.isAvailable }
    var unknownCount: Int { items.filter { $0.status == .unknown }.count }

    var title: String {
        switch target {
        case .meal(_, let name): return "Log \(name)"
        case .extra: return "Add extra"
        }
    }

    /// Criterion 2 — sentence → items → backend totals.
    func read() async {
        let sentence = text.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !sentence.isEmpty, !isReading else { return }
        isReading = true
        defer { isReading = false }
        message = nil
        do {
            let parsed = try await parser.parse(sentence)
            isReviewing = true
            if parsed.isEmpty {
                message = "Couldn't pick out any foods — add them with search."
                items = []
                return
            }
            await recalculate(parsed)
        } catch {
            isReviewing = true
            message = "Couldn't read that — add the foods with search."
        }
    }

    func setAmount(_ amount: Double, at index: Int) async {
        guard items.indices.contains(index), amount > 0 else { return }
        var inputs = items.map(\.input)
        inputs[index].amount = amount
        await recalculate(inputs)
    }

    func setUnit(_ unit: String?, at index: Int) async {
        guard items.indices.contains(index) else { return }
        var inputs = items.map(\.input)
        let trimmed = unit?.trimmingCharacters(in: .whitespaces)
        inputs[index].unit = (trimmed?.isEmpty ?? true) ? nil : trimmed
        await recalculate(inputs)
    }

    func remove(at index: Int) async {
        guard items.indices.contains(index) else { return }
        var inputs = items.map(\.input)
        inputs.remove(at: index)
        await recalculate(inputs)
    }

    /// The food table's exact name always matches; the unit resets to the
    /// food's default serving.
    func replace(at index: Int, with food: FoodSummary) async {
        guard items.indices.contains(index) else { return }
        var inputs = items.map(\.input)
        inputs[index] = FoodItemInput(food: food.name, amount: inputs[index].amount, unit: nil)
        await recalculate(inputs)
    }

    func add(_ food: FoodSummary) async {
        isReviewing = true
        await recalculate(items.map(\.input) + [FoodItemInput(food: food.name, amount: 1, unit: nil)])
    }

    func search() async {
        let query = searchQuery.trimmingCharacters(in: .whitespaces)
        guard query.count >= 2 else {
            searchResults = []
            return
        }
        searchResults = (try? await dietRepository.searchFoods(query)) ?? []
    }

    /// Criteria 2–4 — saves the reviewed items for today.
    func save() async {
        guard !isSaving else { return }
        let inputs = items.map(\.input)
        guard !inputs.isEmpty else {
            message = "Add at least one food."
            return
        }
        isSaving = true
        defer { isSaving = false }
        let rawText = text.trimmingCharacters(in: .whitespacesAndNewlines)
        do {
            let day: DietDay
            switch target {
            case .meal(let id, _):
                day = try await dietRepository.logMealItems(date: date, mealId: id, items: inputs, rawText: rawText.isEmpty ? nil : rawText)
            case .extra:
                day = try await dietRepository.addExtra(date: date, items: inputs, rawText: rawText.isEmpty ? nil : rawText)
            }
            onSaved(day)
        } catch {
            message = "Couldn't save that. Try again."
        }
    }

    private func recalculate(_ inputs: [FoodItemInput]) async {
        guard !inputs.isEmpty else {
            items = []
            totals = Nutrients(kcal: 0, protein: 0, carbs: 0, fat: 0, fibre: 0)
            return
        }
        do {
            let result = try await dietRepository.calculate(inputs)
            items = result.items
            totals = result.totals
        } catch {
            message = "Couldn't work out the numbers. Check your connection."
        }
    }
}
