import XCTest
@testable import Thryve

/// Story 10-01 — the pure part of local habit reminders: which repeating
/// reminders a habit needs, and when. `weekday` uses `Calendar`'s numbering
/// (1 = Sunday ... 7 = Saturday); `nil` means every day.
final class HabitReminderScheduleTests: XCTestCase {
    private func makeHabit(
        id: String = "h1",
        name: String = "Drink Water",
        repeat repeatOption: HabitRepeat = .daily,
        selectedDays: [DayOfWeek]? = nil,
        timeOfDay: String = "08:00",
        remindersEnabled: Bool = true,
        remindBeforeMinutes: Int = 10
    ) -> Habit {
        Habit(id: id, name: name, icon: .waterDrop, repeat: repeatOption, selectedDays: selectedDays, timeOfDay: timeOfDay, remindersEnabled: remindersEnabled, remindBeforeMinutes: remindBeforeMinutes, streak: 0, isDone: nil)
    }

    // Criterion 1
    func testDailyHabitGetsOneEveryDayReminderAtTimeMinusOffset() {
        let reminders = HabitReminderSchedule.reminders(for: makeHabit(timeOfDay: "08:00", remindBeforeMinutes: 10))

        XCTAssertEqual(reminders.count, 1)
        XCTAssertEqual(reminders.first?.hour, 7)
        XCTAssertEqual(reminders.first?.minute, 50)
        XCTAssertNil(reminders.first?.weekday)
        XCTAssertEqual(reminders.first?.identifier, "habit-h1")
    }

    // Criterion 2
    func testRemindersOffMeansNoReminders() {
        XCTAssertTrue(HabitReminderSchedule.reminders(for: makeHabit(remindersEnabled: false)).isEmpty)
    }

    // Criterion 3
    func testSpecificDaysHabitGetsOneReminderPerSelectedDay() {
        let habit = makeHabit(repeat: .specificDays, selectedDays: [.mon, .wed], timeOfDay: "18:00", remindBeforeMinutes: 30)

        let reminders = HabitReminderSchedule.reminders(for: habit)

        XCTAssertEqual(reminders.map(\.identifier), ["habit-h1-mon", "habit-h1-wed"])
        XCTAssertEqual(reminders.map(\.weekday), [2, 4])
        XCTAssertTrue(reminders.allSatisfy { $0.hour == 17 && $0.minute == 30 })
    }

    // Criterion 3 — the story's own example: Monday 00:10, 30 min before →
    // Sunday 23:40. Still identified by the habit's own day (Monday).
    func testOffsetCrossingMidnightMovesASpecificDayReminderToThePreviousDay() {
        let habit = makeHabit(repeat: .specificDays, selectedDays: [.mon], timeOfDay: "00:10", remindBeforeMinutes: 30)

        let reminder = HabitReminderSchedule.reminders(for: habit).first

        XCTAssertEqual(reminder?.weekday, 1)
        XCTAssertEqual(reminder?.hour, 23)
        XCTAssertEqual(reminder?.minute, 40)
        XCTAssertEqual(reminder?.identifier, "habit-h1-mon")
    }

    // Sunday is weekday 1 — the day before it wraps round to Saturday (7).
    func testSundayCrossingMidnightWrapsToSaturday() {
        let habit = makeHabit(repeat: .specificDays, selectedDays: [.sun], timeOfDay: "00:00", remindBeforeMinutes: 5)

        let reminder = HabitReminderSchedule.reminders(for: habit).first

        XCTAssertEqual(reminder?.weekday, 7)
        XCTAssertEqual(reminder?.hour, 23)
        XCTAssertEqual(reminder?.minute, 55)
    }

    // An every-day reminder just wraps the time — the previous day is also
    // a reminder day.
    func testDailyHabitCrossingMidnightJustWrapsTheTime() {
        let reminder = HabitReminderSchedule.reminders(for: makeHabit(timeOfDay: "00:05", remindBeforeMinutes: 60)).first

        XCTAssertEqual(reminder?.hour, 23)
        XCTAssertEqual(reminder?.minute, 5)
        XCTAssertNil(reminder?.weekday)
    }

    func testMalformedTimeOfDayProducesNoRemindersRatherThanAWrongOne() {
        XCTAssertTrue(HabitReminderSchedule.reminders(for: makeHabit(timeOfDay: "8am")).isEmpty)
        XCTAssertTrue(HabitReminderSchedule.reminders(for: makeHabit(timeOfDay: "25:00")).isEmpty)
    }

    func testReminderTextNamesTheHabitAndItsTime() {
        let reminder = HabitReminderSchedule.reminders(for: makeHabit(name: "Drink Water", timeOfDay: "08:00")).first

        XCTAssertEqual(reminder?.title, "Drink Water")
        XCTAssertEqual(reminder?.body, "Coming up at 08:00")
    }

    // Lets the scheduler clear one habit's reminders without touching
    // another habit whose id happens to share a prefix (h1 vs h12).
    func testBelongsToHabitMatchesOnlyThatHabitsIdentifiers() {
        XCTAssertTrue(HabitReminderSchedule.identifier("habit-h1", belongsToHabitId: "h1"))
        XCTAssertTrue(HabitReminderSchedule.identifier("habit-h1-mon", belongsToHabitId: "h1"))
        XCTAssertFalse(HabitReminderSchedule.identifier("habit-h12", belongsToHabitId: "h1"))
        XCTAssertFalse(HabitReminderSchedule.identifier("habit-h12-mon", belongsToHabitId: "h1"))
    }
}
