import XCTest
@testable import Thryve

/// Story 19-03 — the goal on the Dashboard weight card (target line,
/// On track / N kg behind, days to go), the weigh-in reminder, and waist
/// logged with today's weight.
final class GoalTests: XCTestCase {
    final class FakeGoalRepository: GoalRepository {
        var goal: WeightGoal?
        func fetchGoal() async throws -> WeightGoal? { goal }
    }

    final class FakeWeighInReminders: WeighInReminderScheduler {
        private(set) var scheduled: [DayOfWeek] = []
        private(set) var removeCount = 0
        func schedule(weekday: DayOfWeek) async { scheduled.append(weekday) }
        func remove() async { removeCount += 1 }
    }

    final class FakeWeighInSettings: WeighInReminderSettingsStore {
        var areWeighInRemindersEnabled: Bool
        init(_ enabled: Bool = true) { areWeighInRemindersEnabled = enabled }
    }

    final class FakeWeightLogs: WeightLogRepository {
        var logs: [WeightLog] = []
        private(set) var saved: [(weightKg: Double, waistCm: Double?)] = []
        func fetchWeightLogs() async throws -> [WeightLog] { logs }
        func fetchWeightLogs(from date: String) async throws -> [WeightLog] { logs }
        func logTodayWeight(_ weightKg: Double) async throws -> WeightLog { try await logTodayWeight(weightKg, waistCm: nil) }
        func logTodayWeight(_ weightKg: Double, waistCm: Double?) async throws -> WeightLog {
            saved.append((weightKg, waistCm))
            return WeightLog(date: "2026-11-25", weightKg: weightKg, waistCm: waistCm)
        }
    }

    /// Wednesday 2026-11-25, noon.
    private let fixedNow: Date = {
        var c = DateComponents()
        c.year = 2026; c.month = 11; c.day = 25; c.hour = 12
        return Calendar.current.date(from: c)!
    }()

    private func goal(onTrack: Bool?, behind: Double?, daysLeft: Int = 79) -> WeightGoal {
        WeightGoal(
            startDate: "2026-11-18",
            startWeightKg: 110,
            targetDate: "2027-02-12",
            targetWeightKg: 98,
            weighInDay: .wed,
            checkpoints: [GoalCheckpoint(date: "2026-11-25", targetKg: 109), GoalCheckpoint(date: "2026-12-02", targetKg: 108)],
            progress: GoalProgress(
                latestWeighIn: onTrack == nil ? nil : WeighIn(date: "2026-11-25", weightKg: 109.6),
                checkpoint: onTrack == nil ? nil : GoalCheckpoint(date: "2026-11-25", targetKg: 109),
                onTrack: onTrack,
                behindKg: behind,
                daysLeft: daysLeft
            )
        )
    }

    @MainActor
    private func trend(_ goals: FakeGoalRepository, reminders: FakeWeighInReminders = FakeWeighInReminders(), settings: FakeWeighInSettings = FakeWeighInSettings()) -> WeightTrendViewModel {
        WeightTrendViewModel(
            weightLogRepository: FakeWeightLogs(),
            goalServices: GoalServices(goalRepository: goals, weighInReminders: reminders, weighInSettings: settings),
            now: { self.fixedNow }
        )
    }

    @MainActor
    func testStatusBehindAndDaysToGo() async {
        let goals = FakeGoalRepository()
        goals.goal = goal(onTrack: false, behind: 0.6)
        let viewModel = trend(goals)
        await viewModel.load()
        XCTAssertEqual(viewModel.goalStatus, "0.6 kg behind")
        XCTAssertEqual(viewModel.goalDaysText, "79 days to 98 kg")
    }

    @MainActor
    func testStatusOnTrack() async {
        let goals = FakeGoalRepository()
        goals.goal = goal(onTrack: true, behind: 0)
        let viewModel = trend(goals)
        await viewModel.load()
        XCTAssertEqual(viewModel.goalStatus, "On track")
    }

    @MainActor
    func testNoWeighInYetNoStatus() async {
        let goals = FakeGoalRepository()
        goals.goal = goal(onTrack: nil, behind: nil)
        let viewModel = trend(goals)
        await viewModel.load()
        XCTAssertNil(viewModel.goalStatus)
    }

    @MainActor
    func testTargetLineIsInterpolatedForEachDayOfTheRangeFromTheGoalStart() async {
        let goals = FakeGoalRepository()
        goals.goal = goal(onTrack: true, behind: 0)
        let viewModel = trend(goals)
        await viewModel.load()

        // Week range is 19–25 Nov; the goal starts 18 Nov at 110 and the 25 Nov checkpoint is 109.
        XCTAssertEqual(viewModel.targetPoints.count, 7)
        XCTAssertEqual(viewModel.targetPoints.first?.weightKg ?? 0, 110 - 1.0 / 7, accuracy: 0.01)
        XCTAssertEqual(viewModel.targetPoints.last?.weightKg ?? 0, 109, accuracy: 0.01)
    }

    @MainActor
    func testNoGoalNoTargetLineAndTheReminderIsRemoved() async {
        let reminders = FakeWeighInReminders()
        let viewModel = trend(FakeGoalRepository(), reminders: reminders)
        await viewModel.load()
        XCTAssertTrue(viewModel.targetPoints.isEmpty)
        XCTAssertNil(viewModel.goalStatus)
        XCTAssertEqual(reminders.removeCount, 1)
        XCTAssertTrue(reminders.scheduled.isEmpty)
    }

    @MainActor
    func testAGoalSchedulesTheWeighInReminderOnItsDayUnlessTurnedOff() async {
        let goals = FakeGoalRepository()
        goals.goal = goal(onTrack: true, behind: 0)
        let reminders = FakeWeighInReminders()
        await trend(goals, reminders: reminders).load()
        XCTAssertEqual(reminders.scheduled, [.wed])

        let off = FakeWeighInReminders()
        await trend(goals, reminders: off, settings: FakeWeighInSettings(false)).load()
        XCTAssertTrue(off.scheduled.isEmpty)
    }

    @MainActor
    func testTheWeightLogTogglesTheWeighInReminder() async {
        let goals = FakeGoalRepository()
        goals.goal = goal(onTrack: true, behind: 0)
        let reminders = FakeWeighInReminders()
        let settings = FakeWeighInSettings(true)
        let viewModel = WeightLogViewModel(
            weightLogRepository: FakeWeightLogs(),
            goalServices: GoalServices(goalRepository: goals, weighInReminders: reminders, weighInSettings: settings),
            now: { self.fixedNow }
        )
        await viewModel.onAppear()
        XCTAssertTrue(viewModel.hasGoal)

        await viewModel.setWeighInRemindersEnabled(false)
        XCTAssertFalse(settings.areWeighInRemindersEnabled)
        XCTAssertEqual(reminders.removeCount, 1)

        await viewModel.setWeighInRemindersEnabled(true)
        XCTAssertEqual(reminders.scheduled, [.wed])
    }

    @MainActor
    func testWaistIsSavedWithTodaysWeight() async {
        let logs = FakeWeightLogs()
        let viewModel = WeightLogViewModel(weightLogRepository: logs, now: { self.fixedNow })
        await viewModel.onAppear()
        viewModel.weightInput = "109.4"
        viewModel.waistInput = "104,5"

        await viewModel.save()

        XCTAssertEqual(logs.saved.first?.weightKg, 109.4)
        XCTAssertEqual(logs.saved.first?.waistCm, 104.5)
        XCTAssertEqual(viewModel.todayEntry?.waistCm, 104.5)
    }

    @MainActor
    func testAnEmptyWaistSendsNoneAndABadOneIsRefused() async {
        let logs = FakeWeightLogs()
        let viewModel = WeightLogViewModel(weightLogRepository: logs, now: { self.fixedNow })
        await viewModel.onAppear()
        viewModel.weightInput = "109"
        viewModel.waistInput = "12"
        await viewModel.save()
        XCTAssertTrue(logs.saved.isEmpty)
        XCTAssertEqual(viewModel.errorMessage, "Enter your waist in cm (40–250), or leave it empty.")

        viewModel.waistInput = ""
        await viewModel.save()
        XCTAssertEqual(logs.saved.count, 1)
        XCTAssertNil(logs.saved[0].waistCm)
    }
}
