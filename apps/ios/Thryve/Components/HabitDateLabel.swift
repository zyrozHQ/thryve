import Foundation

/// Story 17-03 — "SAT 21 NOV" for a one-time habit's "YYYY-MM-DD" date.
enum HabitDateLabel {
    static func text(for date: String?) -> String {
        guard let date, let parsed = parser.date(from: date) else { return "ONE TIME" }
        return formatter.string(from: parsed).uppercased()
    }

    private static let parser: DateFormatter = {
        let formatter = DateFormatter()
        formatter.dateFormat = "yyyy-MM-dd"
        formatter.locale = Locale(identifier: "en_US_POSIX")
        formatter.timeZone = .current
        return formatter
    }()

    private static let formatter: DateFormatter = {
        let formatter = DateFormatter()
        formatter.dateFormat = "EEE d MMM"
        formatter.locale = Locale(identifier: "en_US_POSIX")
        formatter.timeZone = .current
        return formatter
    }()
}
