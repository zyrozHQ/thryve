import XCTest
@testable import Thryve

/// Story 18-05 — "Log what I ate": the on-device model turns a sentence
/// into items, the backend totals them, the owner reviews and saves.
final class FoodLogViewModelTests: XCTestCase {
    private func repositoryWithFoods() -> FakeDietRepository {
        let repository = FakeDietRepository()
        repository.foodTable = [
            "egg whites": ("Egg white", 33, 17, 3.6),
            "whole eggs": ("Whole egg", 50, 71.5, 6.3),
            "dosa": ("Plain dosa", 36, 137, 3.7),
            "sambar": ("Sambar", 257, 249, 8.6),
            "whole egg": ("Whole egg", 50, 71.5, 6.3),
        ]
        return repository
    }

    @MainActor
    private func makeViewModel(
        _ repository: FakeDietRepository,
        parser: FakeFoodParser,
        target: FoodLogViewModel.Target = .meal(id: "l", name: "Lunch"),
        onSaved: @escaping (DietDay) -> Void = { _ in }
    ) -> FoodLogViewModel {
        FoodLogViewModel(target: target, date: "2026-11-25", parser: parser, dietRepository: repository, onSaved: onSaved)
    }

    @MainActor
    func testReadsTheSentenceThenTotalsTheItems() async {
        let repository = repositoryWithFoods()
        let parser = FakeFoodParser()
        parser.itemsToReturn = [
            FoodItemInput(food: "egg whites", amount: 2, unit: nil),
            FoodItemInput(food: "whole eggs", amount: 2, unit: nil),
            FoodItemInput(food: "dosa", amount: 2, unit: nil),
            FoodItemInput(food: "sambar", amount: 1, unit: nil),
        ]
        let viewModel = makeViewModel(repository, parser: parser)
        viewModel.text = "I ate 2 egg whites and 2 whole eggs with 2 dosa and sambar"

        await viewModel.read()

        XCTAssertEqual(parser.parsedTexts, ["I ate 2 egg whites and 2 whole eggs with 2 dosa and sambar"])
        XCTAssertEqual(viewModel.items.map(\.input.food), ["egg whites", "whole eggs", "dosa", "sambar"])
        XCTAssertEqual(viewModel.items.map(\.status), [.matched, .matched, .matched, .matched])
        XCTAssertEqual(viewModel.totals.kcal, 34 + 143 + 274 + 249, accuracy: 0.1)
        XCTAssertTrue(viewModel.isReviewing)
    }

    @MainActor
    func testAnUnknownFoodIsShownWithoutNumbersAndStillSaves() async {
        let repository = repositoryWithFoods()
        let parser = FakeFoodParser()
        parser.itemsToReturn = [FoodItemInput(food: "kozhukattai", amount: 2, unit: nil), FoodItemInput(food: "dosa", amount: 1, unit: nil)]
        var saved: DietDay?
        let viewModel = makeViewModel(repository, parser: parser, onSaved: { saved = $0 })
        viewModel.text = "2 kozhukattai and a dosa"
        await viewModel.read()

        XCTAssertEqual(viewModel.items[0].status, .unknown)
        XCTAssertNil(viewModel.items[0].nutrients)
        XCTAssertEqual(viewModel.unknownCount, 1)

        await viewModel.save()

        XCTAssertEqual(repository.loggedItems.count, 1)
        XCTAssertEqual(repository.loggedItems[0].mealId, "l")
        XCTAssertEqual(repository.loggedItems[0].items.map(\.food), ["kozhukattai", "dosa"])
        XCTAssertEqual(repository.loggedItems[0].rawText, "2 kozhukattai and a dosa")
        XCTAssertNotNil(saved)
    }

    @MainActor
    func testChangingAnAmountAndRemovingAnItemRecalculates() async {
        let repository = repositoryWithFoods()
        let parser = FakeFoodParser()
        parser.itemsToReturn = [FoodItemInput(food: "dosa", amount: 2, unit: nil), FoodItemInput(food: "sambar", amount: 1, unit: nil)]
        let viewModel = makeViewModel(repository, parser: parser)
        viewModel.text = "2 dosa, sambar"
        await viewModel.read()

        await viewModel.setAmount(3, at: 0)
        XCTAssertEqual(viewModel.items[0].input.amount, 3)
        XCTAssertEqual(viewModel.totals.kcal, 411 + 249, accuracy: 0.1)

        await viewModel.remove(at: 1)
        XCTAssertEqual(viewModel.items.map(\.input.food), ["dosa"])
        XCTAssertEqual(viewModel.totals.kcal, 411, accuracy: 0.1)
    }

    @MainActor
    func testPickingAFoodFromSearchReplacesAnItemWithItsExactName() async {
        let repository = repositoryWithFoods()
        let parser = FakeFoodParser()
        parser.itemsToReturn = [FoodItemInput(food: "egg", amount: 2, unit: nil)]
        let viewModel = makeViewModel(repository, parser: parser)
        viewModel.text = "2 egg"
        await viewModel.read()
        XCTAssertEqual(viewModel.items[0].status, .unknown)

        await viewModel.replace(at: 0, with: FoodSummary(id: "f1", name: "Whole egg", servings: [], defaultServing: "egg"))

        XCTAssertEqual(viewModel.items[0].input.food, "Whole egg")
        XCTAssertEqual(viewModel.items[0].input.amount, 2)
        XCTAssertEqual(viewModel.items[0].status, .matched)
    }

    @MainActor
    func testAddingAFoodFromSearchAppendsOneServing() async {
        let repository = repositoryWithFoods()
        let viewModel = makeViewModel(repository, parser: FakeFoodParser())

        await viewModel.add(FoodSummary(id: "f2", name: "Sambar", servings: [], defaultServing: "bowl"))

        XCTAssertEqual(viewModel.items.map(\.input.food), ["Sambar"])
        XCTAssertEqual(viewModel.items[0].input.amount, 1)
    }

    @MainActor
    func testWithoutTheOnDeviceModelTheReviewOpensEmptyWithSearch() async {
        let parser = FakeFoodParser()
        parser.isAvailable = false
        let viewModel = makeViewModel(repositoryWithFoods(), parser: parser)

        XCTAssertTrue(viewModel.usesManualEntry)
        XCTAssertTrue(viewModel.isReviewing)
        XCTAssertTrue(viewModel.items.isEmpty)
    }

    @MainActor
    func testWhenTheModelFindsNothingTheReviewOpensEmptyAndKeepsTheText() async {
        let parser = FakeFoodParser()
        parser.itemsToReturn = []
        let viewModel = makeViewModel(repositoryWithFoods(), parser: parser)
        viewModel.text = "something odd"

        await viewModel.read()

        XCTAssertTrue(viewModel.isReviewing)
        XCTAssertTrue(viewModel.items.isEmpty)
        XCTAssertEqual(viewModel.text, "something odd")
        XCTAssertEqual(viewModel.message, "Couldn't pick out any foods — add them with search.")
    }

    @MainActor
    func testSavingWithNoItemsIsRefused() async {
        let repository = repositoryWithFoods()
        let viewModel = makeViewModel(repository, parser: FakeFoodParser())
        await viewModel.save()
        XCTAssertEqual(viewModel.message, "Add at least one food.")
        XCTAssertTrue(repository.loggedItems.isEmpty)
    }

    @MainActor
    func testAnExtraIsSavedAsAnExtra() async {
        let repository = repositoryWithFoods()
        let parser = FakeFoodParser()
        parser.itemsToReturn = [FoodItemInput(food: "dosa", amount: 1, unit: nil)]
        let viewModel = makeViewModel(repository, parser: parser, target: .extra)
        viewModel.text = "a dosa at the office"
        await viewModel.read()

        await viewModel.save()

        XCTAssertEqual(repository.addedExtras.count, 1)
        XCTAssertEqual(repository.addedExtras[0].rawText, "a dosa at the office")
        XCTAssertTrue(repository.loggedItems.isEmpty)
    }
}
