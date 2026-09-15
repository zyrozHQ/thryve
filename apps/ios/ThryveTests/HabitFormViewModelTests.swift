import XCTest
@testable import Thryve

/// Story 03-01's Testing Task: the create-mode Edit Existing form —
/// validation (Criterion 3), Reminders disable (Criterion 5), and save
/// (Criterion 7), including that a Daily habit never sends `selectedDays`.
final class HabitFormViewModelTests: XCTestCase {
    private final class FakeHabitRepository: HabitRepository {
        private(set) var createdRequests: [CreateHabitRequest] = []
        var habitToReturn = HabitFormViewModelTests.makeHabit()
        var shouldThrow = false

        func createHabit(_ request: CreateHabitRequest) async throws -> Habit {
            createdRequests.append(request)
            if shouldThrow { throw APIClientError.invalidResponse }
            return habitToReturn
        }

        func fetchHabits() async throws -> [Habit] { [] }
    }

    private static func makeHabit(id: String = "1") -> Habit {
        Habit(
            id: id,
            name: "Drink Water",
            icon: .waterDrop,
            repeat: .daily,
            selectedDays: nil,
            timeOfDay: "08:00",
            remindersEnabled: false,
            remindBeforeMinutes: 10,
            streak: 0
        )
    }

    @MainActor
    func testCannotSaveWithoutAName() {
        let viewModel = HabitFormViewModel(habitRepository: FakeHabitRepository())
        viewModel.name = ""

        XCTAssertFalse(viewModel.canSave)
    }

    @MainActor
    func testCannotSaveSpecificDaysWithZeroSelectedDays() {
        let viewModel = HabitFormViewModel(habitRepository: FakeHabitRepository())
        viewModel.name = "Morning Run"
        viewModel.repeatOption = .specificDays

        XCTAssertFalse(viewModel.canSave)
    }

    @MainActor
    func testCanSaveSpecificDaysOnceAtLeastOneDaySelected() {
        let viewModel = HabitFormViewModel(habitRepository: FakeHabitRepository())
        viewModel.name = "Morning Run"
        viewModel.repeatOption = .specificDays
        viewModel.toggleDay(.mon)

        XCTAssertTrue(viewModel.canSave)
    }

    @MainActor
    func testCanSaveDailyWithJustAName() {
        let viewModel = HabitFormViewModel(habitRepository: FakeHabitRepository())
        viewModel.name = "Drink Water"

        XCTAssertTrue(viewModel.canSave)
    }

    @MainActor
    func testToggleDayAddsAndRemoves() {
        let viewModel = HabitFormViewModel(habitRepository: FakeHabitRepository())

        viewModel.toggleDay(.wed)
        XCTAssertTrue(viewModel.selectedDays.contains(.wed))

        viewModel.toggleDay(.wed)
        XCTAssertFalse(viewModel.selectedDays.contains(.wed))
    }

    @MainActor
    func testRemindBeforeDisabledWhenNotificationsOff() {
        let viewModel = HabitFormViewModel(habitRepository: FakeHabitRepository())
        viewModel.remindersEnabled = false
        XCTAssertFalse(viewModel.isRemindBeforeEnabled)

        viewModel.remindersEnabled = true
        XCTAssertTrue(viewModel.isRemindBeforeEnabled)
    }

    @MainActor
    func testSaveSendsSelectedDaysForSpecificDays() async {
        let repository = FakeHabitRepository()
        let viewModel = HabitFormViewModel(habitRepository: repository)
        viewModel.name = "Morning Run"
        viewModel.repeatOption = .specificDays
        viewModel.toggleDay(.mon)
        viewModel.toggleDay(.wed)

        _ = await viewModel.save()

        XCTAssertEqual(repository.createdRequests.count, 1)
        XCTAssertEqual(Set(repository.createdRequests[0].selectedDays ?? []), [.mon, .wed])
        XCTAssertEqual(repository.createdRequests[0].repeat, .specificDays)
    }

    @MainActor
    func testSaveNeverSendsSelectedDaysForDaily() async {
        let repository = FakeHabitRepository()
        let viewModel = HabitFormViewModel(habitRepository: repository)
        viewModel.name = "Drink Water"
        viewModel.repeatOption = .daily
        // Simulates having previously toggled a day before switching back to Daily.
        viewModel.toggleDay(.mon)

        _ = await viewModel.save()

        XCTAssertNil(repository.createdRequests[0].selectedDays)
    }

    @MainActor
    func testSaveReturnsHabitOnSuccess() async {
        let repository = FakeHabitRepository()
        repository.habitToReturn = Self.makeHabit(id: "42")
        let viewModel = HabitFormViewModel(habitRepository: repository)
        viewModel.name = "Drink Water"

        let habit = await viewModel.save()

        XCTAssertEqual(habit?.id, "42")
        XCTAssertNil(viewModel.saveErrorMessage)
    }

    @MainActor
    func testSaveReturnsNilAndSetsErrorMessageOnFailure() async {
        let repository = FakeHabitRepository()
        repository.shouldThrow = true
        let viewModel = HabitFormViewModel(habitRepository: repository)
        viewModel.name = "Drink Water"

        let habit = await viewModel.save()

        XCTAssertNil(habit)
        XCTAssertNotNil(viewModel.saveErrorMessage)
    }

    @MainActor
    func testSaveDoesNothingWhenNotValid() async {
        let repository = FakeHabitRepository()
        let viewModel = HabitFormViewModel(habitRepository: repository)
        viewModel.name = ""

        let habit = await viewModel.save()

        XCTAssertNil(habit)
        XCTAssertTrue(repository.createdRequests.isEmpty)
    }
}
