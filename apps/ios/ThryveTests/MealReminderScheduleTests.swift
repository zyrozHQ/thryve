import XCTest
@testable import Thryve

/// Story 18-04 — which local notifications the Diet tab schedules: one per
/// meal, 10 minutes before its time, only in the future.
final class MealReminderScheduleTests: XCTestCase {
    private func date(_ y: Int, _ m: Int, _ d: Int, _ h: Int, _ min: Int = 0) -> Date {
        var c = DateComponents()
        c.year = y; c.month = m; c.day = d; c.hour = h; c.minute = min
        return Calendar.current.date(from: c)!
    }

    func testOneReminderPerMealTenMinutesBefore() {
        let day = DietFixtures.day("2026-11-25", meals: [
            DietFixtures.meal("b", "08:00", "Breakfast"),
            DietFixtures.meal("l", "13:30", "Lunch", options: [DietFixtures.option("Vegetarian", "Rice, sambar"), DietFixtures.option("Non-vegetarian", "Rice, fish curry")]),
        ])

        let reminders = MealReminderSchedule.reminders(for: [day], now: date(2026, 11, 25, 6))

        XCTAssertEqual(reminders.map(\.identifier), ["diet-2026-11-25-b", "diet-2026-11-25-l"])
        XCTAssertEqual(reminders[0].components.hour, 7)
        XCTAssertEqual(reminders[0].components.minute, 50)
        XCTAssertEqual(reminders[0].components.day, 25)
        XCTAssertEqual(reminders[1].components.hour, 13)
        XCTAssertEqual(reminders[1].components.minute, 20)
        XCTAssertEqual(reminders[0].title, "Breakfast at 08:00")
        XCTAssertEqual(reminders[1].body, "Rice, sambar — or Rice, fish curry")
    }

    func testSkipsRemindersAlreadyInThePast() {
        let day = DietFixtures.day("2026-11-25", meals: [DietFixtures.meal("b", "08:00", "Breakfast"), DietFixtures.meal("d", "20:00", "Dinner")])
        let reminders = MealReminderSchedule.reminders(for: [day], now: date(2026, 11, 25, 9))
        XCTAssertEqual(reminders.map(\.identifier), ["diet-2026-11-25-d"])
    }

    func testAMealJustAfterMidnightRemindsTheEveningBefore() {
        let day = DietFixtures.day("2026-11-26", meals: [DietFixtures.meal("x", "00:05", "Late snack")])
        let reminders = MealReminderSchedule.reminders(for: [day], now: date(2026, 11, 25, 9))
        XCTAssertEqual(reminders[0].components.day, 25)
        XCTAssertEqual(reminders[0].components.hour, 23)
        XCTAssertEqual(reminders[0].components.minute, 55)
    }

    func testIdentifiersNeverCollideWithHabitReminders() {
        XCTAssertFalse(MealReminderSchedule.identifierPrefix.hasPrefix(HabitReminderSchedule.identifierPrefix))
        XCTAssertFalse(HabitReminderSchedule.identifierPrefix.hasPrefix(MealReminderSchedule.identifierPrefix))
    }
}
