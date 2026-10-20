import XCTest
@testable import Thryve

/// Story 02-02's iOS Task: filter chips (All + 15 real `body_parts`),
/// search, and pagination for the Library screen.
final class LibraryViewModelTests: XCTestCase {
    private final class FakeExerciseRepository: ExerciseRepository {
        struct Call: Equatable {
            let bodyPart: String?
            let search: String?
            let page: Int
            let limit: Int
        }

        var pages: [[Exercise]] = [[]]
        var totalItems = 0
        private(set) var calls: [Call] = []

        func fetchExercises(bodyPart: String?, search: String?, page: Int, limit: Int) async throws -> (items: [Exercise], pagination: APIPaginationMeta) {
            calls.append(Call(bodyPart: bodyPart, search: search, page: page, limit: limit))
            let items = pages[min(calls.count - 1, pages.count - 1)]
            let pagination = APIPaginationMeta(
                totalItems: totalItems,
                itemsPerPage: limit,
                totalPages: Int((Double(totalItems) / Double(limit)).rounded(.up)),
                currentPage: page
            )
            return (items, pagination)
        }

        func fetchRelatedExercises(id: String) async throws -> [Exercise] { [] }
        func fetchExercise(id: String) async throws -> Exercise { fatalError("not used") }
    }

    private func makeExercise(id: String) -> Exercise {
        Exercise(
            id: id,
            name: "Exercise \(id)",
            imageUrl: nil,
            videoUrl: nil,
            equipments: ["Body weight"],
            bodyParts: ["Neck"],
            exerciseType: "weight_reps",
            targetMuscles: nil,
            synergistMuscles: nil,
            sortPriority: 0
        )
    }

    @MainActor
    func testDefaultStateHasAllBodyPartsSelectedAndNoSearch() {
        let viewModel = LibraryViewModel(exerciseRepository: FakeExerciseRepository())

        XCTAssertNil(viewModel.selectedBodyPart)
        XCTAssertTrue(viewModel.exercises.isEmpty)
    }

    /// Story 16-03 — Lyfta's extra body parts come after the original 15, in order.
    @MainActor
    func testBodyPartChipsIncludeLyftasNewCategories() {
        XCTAssertEqual(LibraryViewModel.bodyPartCategories.count, 20)
        XCTAssertEqual(LibraryViewModel.bodyPartCategories.prefix(15).last, "Neck")
        XCTAssertEqual(
            Array(LibraryViewModel.bodyPartCategories.suffix(5)),
            ["Plyometrics", "Weightlifting", "Yoga", "Full body", "Stretching"]
        )
    }

    @MainActor
    func testOnAppearLoadsPageOneWithNoFilters() async {
        let repository = FakeExerciseRepository()
        repository.pages = [[makeExercise(id: "1")]]
        repository.totalItems = 1
        let viewModel = LibraryViewModel(exerciseRepository: repository)

        await viewModel.onAppear()

        XCTAssertEqual(viewModel.exercises.map(\.id), ["1"])
        XCTAssertEqual(repository.calls, [.init(bodyPart: nil, search: nil, page: 1, limit: 20)])
    }

    @MainActor
    func testSelectingABodyPartReloadsFromPageOneWithThatFilter() async {
        let repository = FakeExerciseRepository()
        repository.pages = [[makeExercise(id: "1")], [makeExercise(id: "2")]]
        repository.totalItems = 1
        let viewModel = LibraryViewModel(exerciseRepository: repository)
        await viewModel.onAppear()

        await viewModel.selectBodyPart("Neck")

        XCTAssertEqual(viewModel.selectedBodyPart, "Neck")
        XCTAssertEqual(viewModel.exercises.map(\.id), ["2"])
        XCTAssertEqual(repository.calls.last, .init(bodyPart: "Neck", search: nil, page: 1, limit: 20))
    }

    @MainActor
    func testSearchingReloadsFromPageOneWithThatQuery() async {
        let repository = FakeExerciseRepository()
        repository.pages = [[makeExercise(id: "1")], [makeExercise(id: "2")]]
        repository.totalItems = 1
        let viewModel = LibraryViewModel(exerciseRepository: repository)
        await viewModel.onAppear()

        await viewModel.search("bench")

        XCTAssertEqual(repository.calls.last, .init(bodyPart: nil, search: "bench", page: 1, limit: 20))
    }

    @MainActor
    func testFilterAndSearchCombineOnTheSameRequest() async {
        let repository = FakeExerciseRepository()
        repository.pages = [[makeExercise(id: "1")], [makeExercise(id: "2")]]
        repository.totalItems = 1
        let viewModel = LibraryViewModel(exerciseRepository: repository)
        await viewModel.selectBodyPart("Neck")

        await viewModel.search("side")

        XCTAssertEqual(repository.calls.last, .init(bodyPart: "Neck", search: "side", page: 1, limit: 20))
    }

    @MainActor
    func testLoadingNextPageAppendsRatherThanReplacing() async {
        let repository = FakeExerciseRepository()
        repository.pages = [[makeExercise(id: "1")], [makeExercise(id: "2")]]
        repository.totalItems = 2
        let viewModel = LibraryViewModel(exerciseRepository: repository, pageSize: 1)
        await viewModel.onAppear()

        await viewModel.loadNextPageIfNeeded(currentItem: viewModel.exercises[0])

        XCTAssertEqual(viewModel.exercises.map(\.id), ["1", "2"])
    }

    @MainActor
    func testLoadingNextPageDoesNothingPastTheLastPage() async {
        let repository = FakeExerciseRepository()
        repository.pages = [[makeExercise(id: "1")]]
        repository.totalItems = 1
        let viewModel = LibraryViewModel(exerciseRepository: repository, pageSize: 1)
        await viewModel.onAppear()

        await viewModel.loadNextPageIfNeeded(currentItem: viewModel.exercises[0])

        XCTAssertEqual(repository.calls.count, 1)
        XCTAssertEqual(viewModel.exercises.map(\.id), ["1"])
    }
}
