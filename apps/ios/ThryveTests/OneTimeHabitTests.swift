import XCTest
@testable import Thryve

/// Story 17-03 — one-time habits on iOS: the form's One time schedule +
/// date, the one-shot reminder, the Habits list's "One time" group, and
/// decoding.
final class OneTimeHabitTests: XCTestCase {
    private final class FakeHabitRepository: HabitRepository {
        private(set) var createdRequests: [CreateHabitRequest] = []
        private(set) var updatedRequests: [CreateHabitRequest] = []
        var habits: [Habit] = []

        func createHabit(_ request: CreateHabitRequest) async throws -> Habit {
            createdRequests.append(request)
            return OneTimeHabitTests.habit(repeat: request.repeat, date: request.date)
        }
        func fetchHabits() async throws -> [Habit] { habits }
        func updateHabit(id: String, _ request: CreateHabitRequest) async throws -> Habit {
            updatedRequests.append(request)
            return OneTimeHabitTests.habit(id: id, repeat: request.repeat, date: request.date)
        }
        func deleteHabit(id: String) async throws {}
        func fetchDueHabits(date: String) async throws -> [Habit] { [] }
        func markHabitDone(id: String, date: String) async throws {}
        func unmarkHabitDone(id: String, date: String) async throws {}
    }

    fileprivate static func habit(
        id: String = "h1",
        name: String = "InBody scan",
        repeat repeatOption: HabitRepeat = .once,
        date: String? = "2026-11-21",
        timeOfDay: String = "08:00",
        remindersEnabled: Bool = true,
        remindBeforeMinutes: Int = 10
    ) -> Habit {
        Habit(id: id, name: name, icon: .book, repeat: repeatOption, selectedDays: nil, timeOfDay: timeOfDay, remindersEnabled: remindersEnabled, remindBeforeMinutes: remindBeforeMinutes, streak: 0, isDone: nil, date: date)
    }

    private func date(_ string: String, _ time: String = "00:00") -> Date {
        let formatter = DateFormatter()
        formatter.dateFormat = "yyyy-MM-dd HH:mm"
        formatter.locale = Locale(identifier: "en_US_POSIX")
        formatter.timeZone = .current
        return formatter.date(from: "\(string) \(time)")!
    }

    @MainActor
    private func makeForm(_ repository: FakeHabitRepository, existing: Habit? = nil) -> HabitFormViewModel {
        HabitFormViewModel(habitRepository: repository, reminderScheduler: FakeHabitReminderScheduler(), notificationPermissionRepository: StubNotificationPermissionRepository(), existingHabit: existing)
    }

    // MARK: - Form (Criterion 1)

    @MainActor
    func testOneTimeSendsItsDateAndNoDays() async {
        let repository = FakeHabitRepository()
        let viewModel = makeForm(repository)
        viewModel.name = "InBody scan"
        viewModel.repeatOption = .once
        viewModel.toggleDay(.mon)
        viewModel.oneTimeDate = date("2026-11-21")

        XCTAssertTrue(viewModel.canSave)
        _ = await viewModel.save()

        XCTAssertEqual(repository.createdRequests.first?.repeat, .once)
        XCTAssertEqual(repository.createdRequests.first?.date, "2026-11-21")
        XCTAssertNil(repository.createdRequests.first?.selectedDays)
    }

    @MainActor
    func testRecurringHabitsNeverSendADate() async {
        let repository = FakeHabitRepository()
        let viewModel = makeForm(repository)
        viewModel.name = "Water"
        viewModel.repeatOption = .daily

        _ = await viewModel.save()

        XCTAssertNil(repository.createdRequests.first?.date)
    }

    @MainActor
    func testEditModePrefillsTheOneTimeDate() {
        let viewModel = makeForm(FakeHabitRepository(), existing: Self.habit(date: "2026-12-01"))

        XCTAssertEqual(viewModel.repeatOption, .once)
        XCTAssertEqual(Calendar.current.dateComponents([.year, .month, .day], from: viewModel.oneTimeDate), DateComponents(year: 2026, month: 12, day: 1))
    }

    @MainActor
    func testOneTimeDateDefaultsToToday() {
        let viewModel = makeForm(FakeHabitRepository())
        XCTAssertTrue(Calendar.current.isDateInToday(viewModel.oneTimeDate))
    }

    // MARK: - Reminder (Criterion 5)

    func testOneTimeHabitGetsOneNonRepeatingReminderOnItsDate() {
        let reminders = HabitReminderSchedule.reminders(for: Self.habit(date: "2026-11-21", timeOfDay: "08:00", remindBeforeMinutes: 30), now: date("2026-11-18", "12:00"))

        XCTAssertEqual(reminders.count, 1)
        XCTAssertEqual(reminders.first?.identifier, "habit-h1")
        XCTAssertEqual(reminders.first?.hour, 7)
        XCTAssertEqual(reminders.first?.minute, 30)
        XCTAssertNil(reminders.first?.weekday)
        XCTAssertEqual(reminders.first?.onDate, DateComponents(year: 2026, month: 11, day: 21))
    }

    func testOneTimeReminderCrossingMidnightMovesToTheDayBefore() {
        let reminders = HabitReminderSchedule.reminders(for: Self.habit(date: "2026-11-21", timeOfDay: "00:10", remindBeforeMinutes: 30), now: date("2026-11-18"))

        XCTAssertEqual(reminders.first?.onDate, DateComponents(year: 2026, month: 11, day: 20))
        XCTAssertEqual(reminders.first?.hour, 23)
        XCTAssertEqual(reminders.first?.minute, 40)
    }

    func testNoReminderOnceItsTimeHasPassed() {
        let reminders = HabitReminderSchedule.reminders(for: Self.habit(date: "2026-11-18", timeOfDay: "08:00", remindBeforeMinutes: 10), now: date("2026-11-18", "09:00"))
        XCTAssertTrue(reminders.isEmpty)
    }

    func testNoReminderWithoutADate() {
        XCTAssertTrue(HabitReminderSchedule.reminders(for: Self.habit(date: nil), now: date("2026-11-18")).isEmpty)
    }

    // MARK: - Habits list (Criterion 4)

    @MainActor
    func testListShowsRecurringHabitsThenOneTimeHabitsSoonestFirst() async {
        let repository = FakeHabitRepository()
        repository.habits = [
            Self.habit(id: "later", date: "2026-12-05"),
            Self.habit(id: "daily", repeat: .daily, date: nil),
            Self.habit(id: "soon", date: "2026-11-21"),
        ]
        let viewModel = HabitsViewModel(habitRepository: repository)
        await viewModel.onAppear()

        XCTAssertEqual(viewModel.recurringHabits.map(\.id), ["daily"])
        XCTAssertEqual(viewModel.oneTimeHabits.map(\.id), ["soon", "later"])
    }

    // MARK: - Decoding

    func testDecodesAOneTimeHabit() throws {
        let json = #"{"id":"1","name":"InBody","icon":"book","repeat":"once","date":"2026-11-21","timeOfDay":"08:00","remindersEnabled":false,"remindBeforeMinutes":10,"streak":0}"#
        let habit = try JSONDecoder().decode(Habit.self, from: Data(json.utf8))
        XCTAssertEqual(habit.repeat, .once)
        XCTAssertEqual(habit.date, "2026-11-21")
    }

    func testOneTimeHabitsDontNudgeTheirStreak() {
        XCTAssertEqual(Self.habit().withStreak(5).streak, 0)
    }

    // MARK: - Story 17-04: make a one-time habit recurring

    @MainActor
    func testMakeRecurringSwitchesAOneTimeHabitToDailyAndSavesWithoutADate() async {
        let repository = FakeHabitRepository()
        let viewModel = makeForm(repository, existing: Self.habit(date: "2026-11-21"))
        XCTAssertTrue(viewModel.canMakeRecurring)

        viewModel.makeRecurring()
        XCTAssertEqual(viewModel.repeatOption, .daily)
        XCTAssertFalse(viewModel.canMakeRecurring)
        _ = await viewModel.save()

        XCTAssertEqual(repository.updatedRequests.first?.repeat, .daily)
        XCTAssertNil(repository.updatedRequests.first?.date)
    }

    @MainActor
    func testMakeRecurringIsOnlyOfferedForAnExistingOneTimeHabit() {
        XCTAssertFalse(makeForm(FakeHabitRepository(), existing: Self.habit(repeat: .daily, date: nil)).canMakeRecurring)
        let new = makeForm(FakeHabitRepository())
        new.repeatOption = .once
        XCTAssertFalse(new.canMakeRecurring)
    }
}
