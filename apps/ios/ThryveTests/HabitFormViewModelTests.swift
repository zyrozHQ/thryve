import XCTest
@testable import Thryve

/// Story 03-01's Testing Task: the create-mode Edit Existing form —
/// validation (Criterion 3), Reminders disable (Criterion 5), and save
/// (Criterion 7), including that a Daily habit never sends `selectedDays`.
/// Story 03-02 adds edit-mode pre-fill and `updateHabit` (PATCH) coverage.
/// Story 03-03 adds `delete()` coverage.
final class HabitFormViewModelTests: XCTestCase {
    private final class FakeHabitRepository: HabitRepository {
        private(set) var createdRequests: [CreateHabitRequest] = []
        private(set) var updatedRequests: [(id: String, request: CreateHabitRequest)] = []
        private(set) var deletedIds: [String] = []
        var habitToReturn = HabitFormViewModelTests.makeHabit()
        var shouldThrow = false

        func createHabit(_ request: CreateHabitRequest) async throws -> Habit {
            createdRequests.append(request)
            if shouldThrow { throw APIClientError.invalidResponse }
            return habitToReturn
        }

        func fetchHabits() async throws -> [Habit] { [] }

        func updateHabit(id: String, _ request: CreateHabitRequest) async throws -> Habit {
            updatedRequests.append((id: id, request: request))
            if shouldThrow { throw APIClientError.invalidResponse }
            return habitToReturn
        }

        func deleteHabit(id: String) async throws {
            deletedIds.append(id)
            if shouldThrow { throw APIClientError.invalidResponse }
        }

        func fetchDueHabits(date: String) async throws -> [Habit] { [] }
        func markHabitDone(id: String, date: String) async throws {}
        func unmarkHabitDone(id: String, date: String) async throws {}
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
            streak: 0,
            isDone: nil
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

    // MARK: - Story 03-02: edit mode

    @MainActor
    func testEditModePreFillsAllFieldsFromTheExistingHabit() {
        let existing = Habit(
            id: "9",
            name: "Morning Run",
            icon: .dumbbell,
            repeat: .specificDays,
            selectedDays: [.mon, .wed, .fri],
            timeOfDay: "06:30",
            remindersEnabled: true,
            remindBeforeMinutes: 30,
            streak: 5,
            isDone: nil
        )
        let viewModel = HabitFormViewModel(habitRepository: FakeHabitRepository(), existingHabit: existing)

        XCTAssertTrue(viewModel.isEditMode)
        XCTAssertEqual(viewModel.name, "Morning Run")
        XCTAssertEqual(viewModel.icon, .dumbbell)
        XCTAssertEqual(viewModel.repeatOption, .specificDays)
        XCTAssertEqual(viewModel.selectedDays, [.mon, .wed, .fri])
        XCTAssertTrue(viewModel.remindersEnabled)
        XCTAssertEqual(viewModel.remindBeforeMinutes, 30)
    }

    @MainActor
    func testCreateModeIsNotEditMode() {
        let viewModel = HabitFormViewModel(habitRepository: FakeHabitRepository())

        XCTAssertFalse(viewModel.isEditMode)
    }

    @MainActor
    func testSaveInEditModeCallsUpdateNotCreate() async {
        let repository = FakeHabitRepository()
        let existing = Self.makeHabit(id: "9")
        let viewModel = HabitFormViewModel(habitRepository: repository, existingHabit: existing)
        viewModel.name = "Drink More Water"

        _ = await viewModel.save()

        XCTAssertTrue(repository.createdRequests.isEmpty)
        XCTAssertEqual(repository.updatedRequests.count, 1)
        XCTAssertEqual(repository.updatedRequests[0].id, "9")
        XCTAssertEqual(repository.updatedRequests[0].request.name, "Drink More Water")
    }

    @MainActor
    func testSaveInEditModeReturnsNilAndSetsErrorOnFailure() async {
        let repository = FakeHabitRepository()
        repository.shouldThrow = true
        let existing = Self.makeHabit(id: "9")
        let viewModel = HabitFormViewModel(habitRepository: repository, existingHabit: existing)

        let habit = await viewModel.save()

        XCTAssertNil(habit)
        XCTAssertNotNil(viewModel.saveErrorMessage)
    }

    // MARK: - Story 03-03: delete

    @MainActor
    func testDeleteInCreateModeDoesNothing() async {
        let repository = FakeHabitRepository()
        let viewModel = HabitFormViewModel(habitRepository: repository)

        let result = await viewModel.delete()

        XCTAssertFalse(result)
        XCTAssertTrue(repository.deletedIds.isEmpty)
    }

    @MainActor
    func testDeleteInEditModeCallsRepositoryWithTheHabitsId() async {
        let repository = FakeHabitRepository()
        let existing = Self.makeHabit(id: "9")
        let viewModel = HabitFormViewModel(habitRepository: repository, existingHabit: existing)

        let result = await viewModel.delete()

        XCTAssertTrue(result)
        XCTAssertEqual(repository.deletedIds, ["9"])
    }

    @MainActor
    func testDeleteReturnsFalseAndSetsErrorMessageOnFailure() async {
        let repository = FakeHabitRepository()
        repository.shouldThrow = true
        let existing = Self.makeHabit(id: "9")
        let viewModel = HabitFormViewModel(habitRepository: repository, existingHabit: existing)

        let result = await viewModel.delete()

        XCTAssertFalse(result)
        XCTAssertNotNil(viewModel.deleteErrorMessage)
    }
}
