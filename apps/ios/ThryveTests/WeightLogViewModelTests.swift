import XCTest
@testable import Thryve

/// Story 11-01 — the Weight Log screen: today's entry (log once, then
/// edit in place), past entries read-only, kg only.
final class WeightLogViewModelTests: XCTestCase {
    private final class FakeWeightLogRepository: WeightLogRepository {
        var logsToReturn: [WeightLog] = []
        var shouldThrowOnFetch = false
        var shouldThrowOnLog = false
        private(set) var loggedWeights: [Double] = []
        var today = "2026-09-29"

        func fetchWeightLogs() async throws -> [WeightLog] {
            if shouldThrowOnFetch { throw APIClientError.invalidResponse }
            return logsToReturn
        }

        func fetchWeightLogs(from date: String) async throws -> [WeightLog] { fatalError("not used") }

        func logTodayWeight(_ weightKg: Double) async throws -> WeightLog {
            loggedWeights.append(weightKg)
            if shouldThrowOnLog { throw APIClientError.invalidResponse }
            return WeightLog(date: today, weightKg: weightKg)
        }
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
    private func makeViewModel(_ repository: FakeWeightLogRepository) -> WeightLogViewModel {
        WeightLogViewModel(weightLogRepository: repository, now: { self.fixedNow })
    }

    // Criteria 2/4: today's entry is separated from the history.
    @MainActor
    func testOnAppearSplitsTodaysEntryFromThePastOnes() async {
        let repository = FakeWeightLogRepository()
        repository.logsToReturn = [
            WeightLog(date: "2026-09-29", weightKg: 82),
            WeightLog(date: "2026-09-28", weightKg: 83),
            WeightLog(date: "2026-09-25", weightKg: 84),
        ]
        let viewModel = makeViewModel(repository)

        await viewModel.onAppear()

        XCTAssertEqual(viewModel.todayEntry, WeightLog(date: "2026-09-29", weightKg: 82))
        XCTAssertEqual(viewModel.history.map(\.date), ["2026-09-28", "2026-09-25"])
    }

    // Criterion 2: nothing logged today → the entry field shows.
    @MainActor
    func testWithNothingLoggedTodayTheEntryFieldShows() async {
        let repository = FakeWeightLogRepository()
        repository.logsToReturn = [WeightLog(date: "2026-09-28", weightKg: 83)]
        let viewModel = makeViewModel(repository)

        await viewModel.onAppear()

        XCTAssertNil(viewModel.todayEntry)
        XCTAssertTrue(viewModel.showsEntryField)
    }

    @MainActor
    func testLoggingSavesTodaysWeight() async {
        let repository = FakeWeightLogRepository()
        let viewModel = makeViewModel(repository)
        await viewModel.onAppear()

        viewModel.weightInput = "82.4"
        await viewModel.save()

        XCTAssertEqual(repository.loggedWeights, [82.4])
        XCTAssertEqual(viewModel.todayEntry, WeightLog(date: "2026-09-29", weightKg: 82.4))
        XCTAssertFalse(viewModel.showsEntryField)
        XCTAssertNil(viewModel.errorMessage)
    }

    // Criterion 3: today's entry can be edited; the result replaces it.
    @MainActor
    func testEditingTodayPrefillsAndReplacesTheEntry() async {
        let repository = FakeWeightLogRepository()
        repository.logsToReturn = [WeightLog(date: "2026-09-29", weightKg: 82)]
        let viewModel = makeViewModel(repository)
        await viewModel.onAppear()
        XCTAssertFalse(viewModel.showsEntryField)

        viewModel.startEditing()
        XCTAssertTrue(viewModel.showsEntryField)
        XCTAssertEqual(viewModel.weightInput, "82")

        viewModel.weightInput = "81.5"
        await viewModel.save()

        XCTAssertEqual(viewModel.todayEntry, WeightLog(date: "2026-09-29", weightKg: 81.5))
        XCTAssertFalse(viewModel.isEditing)
        XCTAssertTrue(viewModel.history.isEmpty)
    }

    @MainActor
    func testCancellingAnEditKeepsTheSavedValue() async {
        let repository = FakeWeightLogRepository()
        repository.logsToReturn = [WeightLog(date: "2026-09-29", weightKg: 82)]
        let viewModel = makeViewModel(repository)
        await viewModel.onAppear()

        viewModel.startEditing()
        viewModel.weightInput = "70"
        viewModel.cancelEditing()

        XCTAssertFalse(viewModel.isEditing)
        XCTAssertEqual(viewModel.todayEntry?.weightKg, 82)
        XCTAssertTrue(repository.loggedWeights.isEmpty)
    }

    // A decimal comma (common on many regional keyboards) is accepted.
    @MainActor
    func testADecimalCommaIsAccepted() async {
        let repository = FakeWeightLogRepository()
        let viewModel = makeViewModel(repository)

        viewModel.weightInput = "82,5"
        await viewModel.save()

        XCTAssertEqual(repository.loggedWeights, [82.5])
    }

    // Criterion 6
    @MainActor
    func testInvalidValuesAreRejectedWithoutSaving() async {
        for input in ["", "   ", "0", "-70", "abc", "501"] {
            let repository = FakeWeightLogRepository()
            let viewModel = makeViewModel(repository)

            viewModel.weightInput = input
            await viewModel.save()

            XCTAssertTrue(repository.loggedWeights.isEmpty, "input \(input)")
            XCTAssertNotNil(viewModel.errorMessage, "input \(input)")
        }
    }

    @MainActor
    func testAFailedSaveKeepsTheInputAndShowsAnError() async {
        let repository = FakeWeightLogRepository()
        repository.shouldThrowOnLog = true
        let viewModel = makeViewModel(repository)

        viewModel.weightInput = "82"
        await viewModel.save()

        XCTAssertNotNil(viewModel.errorMessage)
        XCTAssertEqual(viewModel.weightInput, "82")
        XCTAssertNil(viewModel.todayEntry)
        XCTAssertFalse(viewModel.isSaving)
    }

    @MainActor
    func testAFailedLoadShowsAnErrorWithoutCrashing() async {
        let repository = FakeWeightLogRepository()
        repository.shouldThrowOnFetch = true
        let viewModel = makeViewModel(repository)

        await viewModel.onAppear()

        XCTAssertNotNil(viewModel.errorMessage)
        XCTAssertTrue(viewModel.history.isEmpty)
    }
}
