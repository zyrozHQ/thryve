import XCTest
@testable import Thryve

/// Story 10-01, Criterion 4 — on launch, pending reminders are rebuilt from
/// the server's habit list so they can't drift from it.
final class HabitReminderSyncTests: XCTestCase {
    private final class FakeHabitRepository: HabitRepository {
        var habitsToReturn: [Habit] = []
        var shouldThrow = false

        func fetchHabits() async throws -> [Habit] {
            if shouldThrow { throw APIClientError.invalidResponse }
            return habitsToReturn
        }

        func createHabit(_ request: CreateHabitRequest) async throws -> Habit { fatalError("not used") }
        func updateHabit(id: String, _ request: CreateHabitRequest) async throws -> Habit { fatalError("not used") }
        func deleteHabit(id: String) async throws { fatalError("not used") }
        func fetchDueHabits(date: String) async throws -> [Habit] { fatalError("not used") }
        func markHabitDone(id: String, date: String) async throws { fatalError("not used") }
        func unmarkHabitDone(id: String, date: String) async throws { fatalError("not used") }
    }

    private static func makeHabit(id: String) -> Habit {
        Habit(id: id, name: "Habit \(id)", icon: .book, repeat: .daily, selectedDays: nil, timeOfDay: "09:00", remindersEnabled: true, remindBeforeMinutes: 5, streak: 0, isDone: nil)
    }

    func testResyncRebuildsRemindersFromTheServersHabitList() async {
        let repository = FakeHabitRepository()
        repository.habitsToReturn = [Self.makeHabit(id: "a"), Self.makeHabit(id: "b")]
        let scheduler = FakeHabitReminderScheduler()

        await HabitReminderSync(habitRepository: repository, reminderScheduler: scheduler).resync()

        XCTAssertEqual(scheduler.resyncedHabitLists.count, 1)
        XCTAssertEqual(scheduler.resyncedHabitLists.first?.map(\.id), ["a", "b"])
    }

    // Offline / backend down at launch: keep the reminders already on the
    // phone rather than wiping them because the list couldn't be fetched.
    func testAFetchFailureLeavesExistingRemindersAlone() async {
        let repository = FakeHabitRepository()
        repository.shouldThrow = true
        let scheduler = FakeHabitReminderScheduler()

        await HabitReminderSync(habitRepository: repository, reminderScheduler: scheduler).resync()

        XCTAssertTrue(scheduler.resyncedHabitLists.isEmpty)
    }
}
