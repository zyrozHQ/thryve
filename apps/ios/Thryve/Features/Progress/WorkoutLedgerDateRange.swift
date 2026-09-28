import Foundation

/// Story 07-01's date-range filter dropdown (`docs/spec/idea.md`: "Last 30
/// Days"). `.allTime` omits the `from` query param entirely rather than
/// sending some arbitrarily-early date.
enum WorkoutLedgerDateRange: CaseIterable, Identifiable, Equatable {
    case last7Days
    case last30Days
    case last90Days
    case allTime

    var id: Self { self }

    var title: String {
        switch self {
        case .last7Days: "Last 7 Days"
        case .last30Days: "Last 30 Days"
        case .last90Days: "Last 90 Days"
        case .allTime: "All Time"
        }
    }

    private var daysBack: Int? {
        switch self {
        case .last7Days: 7
        case .last30Days: 30
        case .last90Days: 90
        case .allTime: nil
        }
    }

    func fromDateString(asOf now: Date = Date(), calendar: Calendar = .current) -> String? {
        guard let daysBack, let date = calendar.date(byAdding: .day, value: -daysBack, to: now) else { return nil }
        let formatter = DateFormatter()
        formatter.dateFormat = "yyyy-MM-dd"
        formatter.calendar = calendar
        formatter.timeZone = calendar.timeZone
        return formatter.string(from: date)
    }
}
