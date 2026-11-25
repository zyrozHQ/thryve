import Foundation

/// Story 18-04 — one meal reminder: a one-shot notification on a specific
/// day and time.
struct MealReminder: Equatable {
    let identifier: String
    let title: String
    let body: String
    /// Year, month, day, hour, minute.
    let components: DateComponents
}

/// The pure part of meal reminders — which notifications the next days'
/// meals need. No `UserNotifications` here, so it's unit-testable.
enum MealReminderSchedule {
    /// Distinct from `HabitReminderSchedule.identifierPrefix` ("habit-") so
    /// a habit resync never removes meal reminders, and vice versa.
    static let identifierPrefix = "diet-"
    static let minutesBefore = 10

    static func reminders(for days: [DietDay], now: Date, calendar: Calendar = .current) -> [MealReminder] {
        var result: [MealReminder] = []
        for day in days {
            for meal in day.meals {
                guard let mealDate = mealDate(day.date, meal.time, calendar: calendar),
                      let fireDate = calendar.date(byAdding: .minute, value: -minutesBefore, to: mealDate),
                      fireDate > now
                else { continue }

                result.append(
                    MealReminder(
                        identifier: "\(identifierPrefix)\(day.date)-\(meal.id)",
                        title: "\(meal.name) at \(meal.time)",
                        body: meal.options.map(\.description).joined(separator: " — or "),
                        components: calendar.dateComponents([.year, .month, .day, .hour, .minute], from: fireDate)
                    )
                )
            }
        }
        return result
    }

    private static func mealDate(_ date: String, _ time: String, calendar: Calendar) -> Date? {
        let d = date.split(separator: "-").compactMap { Int($0) }
        let t = time.split(separator: ":").compactMap { Int($0) }
        guard d.count == 3, t.count == 2 else { return nil }
        var c = DateComponents()
        c.year = d[0]; c.month = d[1]; c.day = d[2]; c.hour = t[0]; c.minute = t[1]
        return calendar.date(from: c)
    }
}
