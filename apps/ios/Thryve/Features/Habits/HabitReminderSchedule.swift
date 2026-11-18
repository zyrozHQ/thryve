import Foundation

/// Story 10-01 — one repeating local reminder: fires every week on `weekday`
/// (`Calendar` numbering, 1 = Sunday ... 7 = Saturday), or every day when
/// `weekday` is nil.
struct HabitReminder: Equatable {
    let identifier: String
    let title: String
    let body: String
    let hour: Int
    let minute: Int
    let weekday: Int?
    /// Story 17-03 — set for a one-time habit: fires once on this day
    /// (year/month/day) instead of repeating.
    var onDate: DateComponents? = nil
}

/// Story 10-01 — the pure part of local habit reminders: which repeating
/// reminders a habit needs, and when. No `UserNotifications` here, so the
/// offset/midnight/weekday arithmetic is unit-testable directly.
enum HabitReminderSchedule {
    static func reminders(for habit: Habit, now: Date = Date()) -> [HabitReminder] {
        guard habit.remindersEnabled, let (hour, minute) = parse(habit.timeOfDay) else { return [] }

        var minutes = hour * 60 + minute - habit.remindBeforeMinutes
        // Offset crossed midnight — the reminder belongs to the day before.
        var daysBack = 0
        while minutes < 0 {
            minutes += 24 * 60
            daysBack += 1
        }
        let reminderHour = minutes / 60
        let reminderMinute = minutes % 60
        let title = habit.name
        let body = "Coming up at \(habit.timeOfDay)"

        switch habit.repeat {
        case .daily:
            // Every day is a reminder day, so "the day before" is too —
            // wrapping the time is all that's needed.
            return [HabitReminder(identifier: "habit-\(habit.id)", title: title, body: body, hour: reminderHour, minute: reminderMinute, weekday: nil)]
        case .once:
            return oneTimeReminder(for: habit, hour: reminderHour, minute: reminderMinute, daysBack: daysBack, now: now, title: title, body: body)
        case .specificDays:
            return DayOfWeek.allCases
                .filter { (habit.selectedDays ?? []).contains($0) }
                .map { day in
                    HabitReminder(
                        identifier: "habit-\(habit.id)-\(day.rawValue)",
                        title: title,
                        body: body,
                        hour: reminderHour,
                        minute: reminderMinute,
                        weekday: shift(day.calendarWeekday, back: daysBack)
                    )
                }
        }
    }

    /// Story 17-03 — one non-repeating reminder on the habit's date (the day
    /// before when the offset crosses midnight); none once that moment has
    /// passed or without a date.
    private static func oneTimeReminder(for habit: Habit, hour: Int, minute: Int, daysBack: Int, now: Date, title: String, body: String) -> [HabitReminder] {
        let calendar = Calendar.current
        let parts = (habit.date ?? "").split(separator: "-").compactMap { Int($0) }
        guard parts.count == 3,
              let day = calendar.date(from: DateComponents(year: parts[0], month: parts[1], day: parts[2])),
              let reminderDay = calendar.date(byAdding: .day, value: -daysBack, to: day),
              let fireDate = calendar.date(bySettingHour: hour, minute: minute, second: 0, of: reminderDay),
              fireDate > now
        else { return [] }
        let onDate = calendar.dateComponents([.year, .month, .day], from: reminderDay)
        return [HabitReminder(identifier: "habit-\(habit.id)", title: title, body: body, hour: hour, minute: minute, weekday: nil, onDate: onDate)]
    }

    /// Whether a pending notification identifier is one of this habit's —
    /// exact, so habit "h1" never matches habit "h12"'s reminders.
    static func identifier(_ identifier: String, belongsToHabitId habitId: String) -> Bool {
        let base = "habit-\(habitId)"
        return identifier == base || identifier.hasPrefix("\(base)-")
    }

    static let identifierPrefix = "habit-"

    /// "HH:mm" (24-hour, the backend's `timeOfDay` format) → hour/minute,
    /// or nil for anything else — better no reminder than a wrong one.
    private static func parse(_ timeOfDay: String) -> (Int, Int)? {
        let parts = timeOfDay.split(separator: ":")
        guard parts.count == 2,
              let hour = Int(parts[0]), let minute = Int(parts[1]),
              (0 ..< 24).contains(hour), (0 ..< 60).contains(minute)
        else { return nil }
        return (hour, minute)
    }

    private static func shift(_ weekday: Int, back days: Int) -> Int {
        ((weekday - 1 - days) % 7 + 7) % 7 + 1
    }
}

extension DayOfWeek {
    /// `Calendar`'s `.weekday` numbering: 1 = Sunday ... 7 = Saturday.
    var calendarWeekday: Int {
        switch self {
        case .sun: 1
        case .mon: 2
        case .tue: 3
        case .wed: 4
        case .thu: 5
        case .fri: 6
        case .sat: 7
        }
    }
}
