import XCTest
@testable import Thryve

/// Story 11-02 — the Dashboard's Weight card: a 7- or 30-day line of
/// logged weight, with the latest value and the change over the range.
final class WeightTrendViewModelTests: XCTestCase {
    private final class FakeWeightLogRepository: WeightLogRepository {
        /// Newest first, as the backend returns them.
        var logsToReturn: [WeightLog] = []
        var shouldThrow = false
        private(set) var requestedFromDates: [String] = []

        func fetchWeightLogs() async throws -> [WeightLog] { fatalError("not used") }

        func fetchWeightLogs(from date: String) async throws -> [WeightLog] {
            requestedFromDates.append(date)
            if shouldThrow { throw APIClientError.invalidResponse }
            return logsToReturn
        }

        func logTodayWeight(_ weightKg: Double) async throws -> WeightLog { fatalError("not used") }
    }

    /// 2026-09-29 at noon, local time — "today" for every test here.
    private let fixedNow: Date = {
        var components = DateComponents()
        components.year = 2026
        components.month = 9
        components.day = 29
        components.hour = 12
        return Calendar.current.date(from: components)!
    }()

    @MainActor
    private func makeViewModel(_ repository: FakeWeightLogRepository) -> WeightTrendViewModel {
        WeightTrendViewModel(weightLogRepository: repository, now: { self.fixedNow })
    }

    // Criterion 2: 7 days by default — today and the 6 before it.
    @MainActor
    func testLoadsTheLastSevenDaysByDefault() async {
        let repository = FakeWeightLogRepository()
        let viewModel = makeViewModel(repository)

        await viewModel.load()

        XCTAssertEqual(viewModel.range, .week)
        XCTAssertEqual(repository.requestedFromDates, ["2026-09-23"])
    }

    // Criterion 2: 30 days max — switching reloads that range.
    @MainActor
    func testSwitchingToThirtyDaysReloadsThatRange() async {
        let repository = FakeWeightLogRepository()
        let viewModel = makeViewModel(repository)

        await viewModel.selectRange(.month)

        XCTAssertEqual(viewModel.range, .month)
        XCTAssertEqual(repository.requestedFromDates, ["2026-08-31"])
    }

    // Criterion 3: charted oldest first, one point per logged day.
    @MainActor
    func testPointsAreOldestFirst() async {
        let repository = FakeWeightLogRepository()
        repository.logsToReturn = [
            WeightLog(date: "2026-09-29", weightKg: 82),
            WeightLog(date: "2026-09-27", weightKg: 83),
            WeightLog(date: "2026-09-24", weightKg: 84),
        ]
        let viewModel = makeViewModel(repository)

        await viewModel.load()

        XCTAssertEqual(viewModel.points.map(\.weightKg), [84, 83, 82])
        XCTAssertEqual(viewModel.points.first.map { Calendar.current.component(.day, from: $0.date) }, 24)
    }

    // Criterion 3: the x-axis spans the whole range, not just the data.
    @MainActor
    func testTheDateDomainSpansTheWholeRange() async {
        let viewModel = makeViewModel(FakeWeightLogRepository())

        await viewModel.load()

        XCTAssertEqual(Calendar.current.component(.day, from: viewModel.dateDomain.lowerBound), 23)
        XCTAssertTrue(Calendar.current.isDate(viewModel.dateDomain.upperBound, inSameDayAs: fixedNow))
    }

    // Criterion 4: latest weight and the change over the range.
    @MainActor
    func testLatestAndChangeOverTheRange() async {
        let repository = FakeWeightLogRepository()
        repository.logsToReturn = [
            WeightLog(date: "2026-09-29", weightKg: 82.3),
            WeightLog(date: "2026-09-24", weightKg: 83.5),
        ]
        let viewModel = makeViewModel(repository)

        await viewModel.load()

        XCTAssertEqual(viewModel.latestWeightKg, 82.3)
        XCTAssertEqual(viewModel.changeKg ?? 0, -1.2, accuracy: 0.0001)
    }

    // Criterion 4: a change needs two points.
    @MainActor
    func testNoChangeWithASinglePoint() async {
        let repository = FakeWeightLogRepository()
        repository.logsToReturn = [WeightLog(date: "2026-09-29", weightKg: 82)]
        let viewModel = makeViewModel(repository)

        await viewModel.load()

        XCTAssertEqual(viewModel.latestWeightKg, 82)
        XCTAssertNil(viewModel.changeKg)
    }

    // Criterion 5
    @MainActor
    func testEmptyRangeIsEmpty() async {
        let viewModel = makeViewModel(FakeWeightLogRepository())

        await viewModel.load()

        XCTAssertTrue(viewModel.isEmpty)
        XCTAssertNil(viewModel.latestWeightKg)
        XCTAssertNil(viewModel.changeKg)
    }

    @MainActor
    func testAFailedLoadReadsAsEmptyWithoutCrashing() async {
        let repository = FakeWeightLogRepository()
        repository.shouldThrow = true
        let viewModel = makeViewModel(repository)

        await viewModel.load()

        XCTAssertTrue(viewModel.isEmpty)
    }
}
