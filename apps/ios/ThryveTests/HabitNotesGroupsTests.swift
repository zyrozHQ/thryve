import XCTest
@testable import Thryve

/// Story 19-01 — habit notes ("3.5 L", "with lunch") and groups (Daily,
/// Supplements, Health, Other); the Habits list and the Dashboard's due
/// list are grouped, empty groups hidden, one-time habits on their own.
final class HabitNotesGroupsTests: XCTestCase {
    private final class FakeHabitRepository: HabitRepository {
        private(set) var createdRequests: [CreateHabitRequest] = []
        private(set) var updatedRequests: [CreateHabitRequest] = []
        var habitToReturn: Habit

        init(habit: Habit) { habitToReturn = habit }

        func createHabit(_ request: CreateHabitRequest) async throws -> Habit {
            createdRequests.append(request)
            return habitToReturn
        }
        func fetchHabits() async throws -> [Habit] { [] }
        func updateHabit(id: String, _ request: CreateHabitRequest) async throws -> Habit {
            updatedRequests.append(request)
            return habitToReturn
        }
        func deleteHabit(id: String) async throws {}
        func fetchDueHabits(date: String) async throws -> [Habit] { [] }
        func markHabitDone(id: String, date: String) async throws {}
        func unmarkHabitDone(id: String, date: String) async throws {}
    }

    private func habit(_ id: String, _ name: String, group: HabitGroup?, note: String? = nil, repeat r: HabitRepeat = .daily) -> Habit {
        var h = Habit(id: id, name: name, icon: .pill, repeat: r, selectedDays: nil, timeOfDay: "09:00", remindersEnabled: false, remindBeforeMinutes: 10, streak: 0, isDone: nil, date: r == .once ? "2026-12-01" : nil)
        h.note = note
        h.group = group
        return h
    }

    func testGroupsInFixedOrderHidingEmptyOnesAndPuttingOneTimeLast() {
        let habits = [
            habit("1", "Sun", group: .health),
            habit("2", "Multivitamin", group: .supplements, note: "with lunch"),
            habit("3", "Water", group: nil, note: "3.5 L"),
            habit("4", "Buy gym shoes", group: .health, repeat: .once),
            habit("5", "Zinc", group: .supplements),
        ]

        let groups = HabitGrouping.groups(habits)

        XCTAssertEqual(groups.map(\.title), ["DAILY", "SUPPLEMENTS", "HEALTH", "ONE TIME"])
        XCTAssertEqual(groups.map { $0.habits.map(\.name) }, [["Water"], ["Multivitamin", "Zinc"], ["Sun"], ["Buy gym shoes"]])
    }

    func testAHabitWithoutAGroupReadsAsDaily() throws {
        let json = """
        {"id":"1","name":"Water","icon":"waterDrop","repeat":"daily","timeOfDay":"09:00","remindersEnabled":false,"remindBeforeMinutes":10,"streak":2}
        """.data(using: .utf8)!
        let decoded = try JSONDecoder().decode(Habit.self, from: json)
        XCTAssertNil(decoded.note)
        XCTAssertEqual(decoded.displayGroup, .daily)
    }

    func testTitleWithNote() {
        XCTAssertEqual(habit("1", "Water", group: .daily, note: "3.5 L").titleWithNote, "Water — 3.5 L")
        XCTAssertEqual(habit("1", "Water", group: .daily).titleWithNote, "Water")
    }

    @MainActor
    func testTheFormSendsTheNoteAndGroup() async {
        let repository = FakeHabitRepository(habit: habit("1", "Multivitamin", group: .supplements))
        let viewModel = HabitFormViewModel(
            habitRepository: repository,
            reminderScheduler: FakeHabitReminderScheduler(),
            notificationPermissionRepository: FakeNotificationPermissions()
        )
        viewModel.name = "Multivitamin"
        viewModel.note = " with lunch "
        viewModel.group = .supplements

        await viewModel.save()

        XCTAssertEqual(repository.createdRequests.first?.note, "with lunch")
        XCTAssertEqual(repository.createdRequests.first?.group, .supplements)
    }

    @MainActor
    func testEditingPrefillsTheNoteAndGroupAndAnEmptyNoteClearsIt() async {
        let existing = habit("1", "Multivitamin", group: .supplements, note: "with lunch")
        let repository = FakeHabitRepository(habit: existing)
        let viewModel = HabitFormViewModel(
            habitRepository: repository,
            reminderScheduler: FakeHabitReminderScheduler(),
            notificationPermissionRepository: FakeNotificationPermissions(),
            existingHabit: existing
        )
        XCTAssertEqual(viewModel.note, "with lunch")
        XCTAssertEqual(viewModel.group, .supplements)

        viewModel.note = "  "
        await viewModel.save()

        XCTAssertEqual(repository.updatedRequests.first?.note, "")
    }
}

private final class FakeNotificationPermissions: NotificationPermissionRepository {
    func currentStatus() async -> NotificationPermissionStatus { .allowed }
    func requestPermission() async -> NotificationPermissionStatus { .allowed }
}
