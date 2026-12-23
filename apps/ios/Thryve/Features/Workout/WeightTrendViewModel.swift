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
    private let goalServices: GoalServices?
    private let now: () -> Date

    /// Story 19-03 — the goal, when one is set.
    private(set) var goal: WeightGoal?
    /// The goal's target for each day of the range (straight between its
    /// start and checkpoints), drawn as a dashed line.
    private(set) var targetPoints: [Point] = []

    private(set) var range: Range = .week
    /// One per logged day, oldest first — unlogged days are simply absent,
    /// so the line connects the logged ones (Criterion 3).
    private(set) var points: [Point] = []
    private(set) var isLoading = false

    /// `now` is injectable so tests can pin "today".
    init(weightLogRepository: WeightLogRepository, goalServices: GoalServices? = nil, now: @escaping () -> Date = Date.init) {
        self.weightLogRepository = weightLogRepository
        self.goalServices = goalServices
        self.now = now
    }

    /// "On track" / "0.6 kg behind"; nil without a goal or a weigh-in.
    var goalStatus: String? {
        guard let progress = goal?.progress, let onTrack = progress.onTrack else { return nil }
        if onTrack { return "On track" }
        return "\(Self.formatKg(progress.behindKg ?? 0)) kg behind"
    }

    /// "72 days to 70 kg".
    var goalDaysText: String? {
        guard let goal else { return nil }
        let target = Self.formatKg(goal.targetWeightKg)
        return goal.progress.daysLeft > 0 ? "\(goal.progress.daysLeft) days to \(target) kg" : "Target date reached · \(target) kg"
    }

    private static func formatKg(_ value: Double) -> String {
        value.truncatingRemainder(dividingBy: 1) == 0 ? String(Int(value)) : String(format: "%.1f", value)
    }

    /// Straight lines between the goal's start and its checkpoints.
    private func targetLine(_ goal: WeightGoal) -> [Point] {
        let anchors: [(Date, Double)] = ([GoalCheckpoint(date: goal.startDate, targetKg: goal.startWeightKg)] + goal.checkpoints)
            .compactMap { c in Self.dateFormatter.date(from: c.date).map { ($0, c.targetKg) } }
            .sorted { $0.0 < $1.0 }
        guard let first = anchors.first, let last = anchors.last else { return [] }
        var out: [Point] = []
        var day = startDate
        while day <= today {
            if day >= first.0 && day <= last.0, let next = anchors.firstIndex(where: { $0.0 >= day }) {
                let b = anchors[next]
                let a = next > 0 ? anchors[next - 1] : b
                let span = b.0.timeIntervalSince(a.0)
                let value = span == 0 ? b.1 : a.1 + (b.1 - a.1) * day.timeIntervalSince(a.0) / span
                out.append(Point(date: day, weightKg: value))
            }
            guard let nextDay = Calendar.current.date(byAdding: .day, value: 1, to: day) else { break }
            day = nextDay
        }
        return out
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

        // Story 19-03 — the goal and its weigh-in reminder.
        if let goalServices {
            goal = try? await goalServices.goalRepository.fetchGoal()
            targetPoints = goal.map(targetLine) ?? []
            await goalServices.syncReminder(for: goal)
        }
    }

    func selectRange(_ newRange: Range) async {
        range = newRange
        await load()
    }
}
