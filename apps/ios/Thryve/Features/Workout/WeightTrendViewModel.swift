import Foundation

/// Story 11-02 — the Dashboard's Weight card: logged weight (Story 11-01)
/// over the last 7 or 30 days as a line, with the latest value and the
/// change over the range.
@Observable
@MainActor
final class WeightTrendViewModel {
    enum Range: Int, CaseIterable, Identifiable {
        case week = 7
        case month = 30

        var id: Int { rawValue }
        var label: String { self == .week ? "7D" : "30D" }
    }

    struct Point: Identifiable, Equatable {
        let date: Date
        let weightKg: Double
        var id: Date { date }
    }

    private let weightLogRepository: WeightLogRepository
    private let now: () -> Date

    private(set) var range: Range = .week
    /// One per logged day, oldest first — unlogged days are simply absent,
    /// so the line connects the logged ones (Criterion 3).
    private(set) var points: [Point] = []
    private(set) var isLoading = false

    /// `now` is injectable so tests can pin "today".
    init(weightLogRepository: WeightLogRepository, now: @escaping () -> Date = Date.init) {
        self.weightLogRepository = weightLogRepository
        self.now = now
    }

    private static let dateFormatter: DateFormatter = {
        let formatter = DateFormatter()
        formatter.dateFormat = "yyyy-MM-dd"
        formatter.locale = Locale(identifier: "en_US_POSIX")
        formatter.timeZone = .current
        return formatter
    }()

    private var today: Date { Calendar.current.startOfDay(for: now()) }

    /// First day of the range — today counts as one of its days.
    private var startDate: Date {
        Calendar.current.date(byAdding: .day, value: -(range.rawValue - 1), to: today) ?? today
    }

    /// Criterion 3: the x-axis spans the whole range, not just the data.
    var dateDomain: ClosedRange<Date> { startDate ... today }

    var isEmpty: Bool { points.isEmpty }
    var latestWeightKg: Double? { points.last?.weightKg }

    /// Criterion 4: latest minus earliest in the range; needs two points.
    var changeKg: Double? {
        guard points.count >= 2, let first = points.first, let last = points.last else { return nil }
        return last.weightKg - first.weightKg
    }

    func load() async {
        isLoading = true
        defer { isLoading = false }
        let from = Self.dateFormatter.string(from: startDate)
        let logs = (try? await weightLogRepository.fetchWeightLogs(from: from)) ?? []
        points = logs
            .compactMap { log in Self.dateFormatter.date(from: log.date).map { Point(date: $0, weightKg: log.weightKg) } }
            .sorted { $0.date < $1.date }
    }

    func selectRange(_ newRange: Range) async {
        range = newRange
        await load()
    }
}
