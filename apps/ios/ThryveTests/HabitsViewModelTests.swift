import XCTest
@testable import Thryve

/// Story 03-01's Criterion 7 (saving a new habit immediately appears on the
/// list) plus `onAppear`'s fetch, pulled forward from Story 03-04.
final class HabitsViewModelTests: XCTestCase {
    private final class FakeHabitRepository: HabitRepository {
        var habitsToReturn: [Habit] = []
        var shouldThrowOnFetch = false

        func createHabit(_ request: CreateHabitRequest) async throws -> Habit {
            fatalError("not used by these tests")
        }

        func fetchHabits() async throws -> [Habit] {
            if shouldThrowOnFetch { throw APIClientError.invalidResponse }
            return habitsToReturn
        }

        func updateHabit(id: String, _ request: CreateHabitRequest) async throws -> Habit {
            fatalError("not used by these tests")
        }

        func deleteHabit(id: String) async throws {
            fatalError("not used by these tests")
        }

        func fetchDueHabits(date: String) async throws -> [Habit] {
            fatalError("not used by these tests")
        }

        func markHabitDone(id: String, date: String) async throws {
            fatalError("not used by these tests")
        }

        func unmarkHabitDone(id: String, date: String) async throws {
            fatalError("not used by these tests")
        }
    }

    private func makeHabit(id: String = "1") -> Habit {
        Habit(
            id: id,
            name: "Drink Water",
            icon: .waterDrop,
            repeat: .daily,
            selectedDays: nil,
            timeOfDay: "08:00",
            remindersEnabled: false,
            remindBeforeMinutes: 10,
            streak: 0,
            isDone: nil
        )
    }

    @MainActor
    func testStartsWithNoHabitsAndCreateFormHidden() {
        let viewModel = HabitsViewModel(habitRepository: FakeHabitRepository())

        XCTAssertTrue(viewModel.habits.isEmpty)
        XCTAssertFalse(viewModel.isShowingCreateForm)
    }

    @MainActor
    func testStartCreatingHabitShowsTheForm() {
        let viewModel = HabitsViewModel(habitRepository: FakeHabitRepository())

        viewModel.startCreatingHabit()

        XCTAssertTrue(viewModel.isShowingCreateForm)
    }

    @MainActor
    func testHabitCreatedAppendsToTheListAndDismissesTheForm() {
        let viewModel = HabitsViewModel(habitRepository: FakeHabitRepository())
        viewModel.startCreatingHabit()

        viewModel.habitCreated(makeHabit())

        XCTAssertEqual(viewModel.habits.map(\.id), ["1"])
        XCTAssertFalse(viewModel.isShowingCreateForm)
    }

    @MainActor
    func testMultipleCreatedHabitsAllAppear() {
        let viewModel = HabitsViewModel(habitRepository: FakeHabitRepository())

        viewModel.habitCreated(makeHabit(id: "1"))
        viewModel.habitCreated(makeHabit(id: "2"))

        XCTAssertEqual(viewModel.habits.map(\.id), ["1", "2"])
    }

    @MainActor
    func testOnAppearFetchesAndPopulatesHabits() async {
        let repository = FakeHabitRepository()
        repository.habitsToReturn = [makeHabit(id: "1"), makeHabit(id: "2")]
        let viewModel = HabitsViewModel(habitRepository: repository)

        await viewModel.onAppear()

        XCTAssertEqual(viewModel.habits.map(\.id), ["1", "2"])
    }

    @MainActor
    func testOnAppearFailsSilentlyToAnEmptyList() async {
        let repository = FakeHabitRepository()
        repository.shouldThrowOnFetch = true
        let viewModel = HabitsViewModel(habitRepository: repository)

        await viewModel.onAppear()

        XCTAssertTrue(viewModel.habits.isEmpty)
    }

    // MARK: - Story 03-02, Criterion 3: edit reflects immediately

    @MainActor
    func testHabitUpdatedReplacesTheMatchingHabitInPlace() {
        let viewModel = HabitsViewModel(habitRepository: FakeHabitRepository())
        viewModel.habitCreated(makeHabit(id: "1"))
        viewModel.habitCreated(makeHabit(id: "2"))

        let updated = Habit(
            id: "1",
            name: "Renamed",
            icon: .flame,
            repeat: .daily,
            selectedDays: nil,
            timeOfDay: "09:00",
            remindersEnabled: false,
            remindBeforeMinutes: 10,
            streak: 0,
            isDone: nil
        )
        viewModel.habitUpdated(updated)

        XCTAssertEqual(viewModel.habits.map(\.id), ["1", "2"])
        XCTAssertEqual(viewModel.habits[0].name, "Renamed")
    }

    @MainActor
    func testHabitUpdatedForAnUnknownIdDoesNothing() {
        let viewModel = HabitsViewModel(habitRepository: FakeHabitRepository())
        viewModel.habitCreated(makeHabit(id: "1"))

        viewModel.habitUpdated(makeHabit(id: "unknown"))

        XCTAssertEqual(viewModel.habits.map(\.id), ["1"])
    }

    // MARK: - Story 03-03, Criterion 3: delete removes from the list immediately

    @MainActor
    func testHabitDeletedRemovesItFromTheList() {
        let viewModel = HabitsViewModel(habitRepository: FakeHabitRepository())
        viewModel.habitCreated(makeHabit(id: "1"))
        viewModel.habitCreated(makeHabit(id: "2"))

        viewModel.habitDeleted(id: "1")

        XCTAssertEqual(viewModel.habits.map(\.id), ["2"])
    }

    @MainActor
    func testHabitDeletedForAnUnknownIdDoesNothing() {
        let viewModel = HabitsViewModel(habitRepository: FakeHabitRepository())
        viewModel.habitCreated(makeHabit(id: "1"))

        viewModel.habitDeleted(id: "unknown")

        XCTAssertEqual(viewModel.habits.map(\.id), ["1"])
    }
}
