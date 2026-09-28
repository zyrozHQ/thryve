import XCTest
@testable import Thryve

/// Story 01-02's Testing Task: the CUT/BULK/MAINTENANCE label's derivation
/// logic across boundary cases, plus the KG/CM ↔ LBS/IN toggle's precision
/// guarantee (Criterion 4) — using a fake repository so no network call
/// happens in a unit test.
final class PhysicalBaselineViewModelTests: XCTestCase {
    private final class FakeProfileRepository: ProfileRepository {
        var savedRequest: UpdatePhysicalBaselineRequest?
        var shouldThrow = false

        func updatePhysicalBaseline(_ request: UpdatePhysicalBaselineRequest) async throws -> Profile {
            if shouldThrow { throw APIClientError.invalidResponse }
            savedRequest = request
            return Profile(
                id: "fake-id",
                currentWeightKg: request.currentWeightKg,
                goalWeightKg: request.goalWeightKg,
                heightCm: request.heightCm,
                bodyFatPercent: request.bodyFatPercent,
                name: nil,
                avatarUrl: nil
            )
        }

        func fetchProfile() async throws -> Profile { fatalError("not used") }
        func updateProfile(_ request: UpdateProfileRequest) async throws -> Profile { fatalError("not used") }
        func uploadAvatar(_ imageData: Data, contentType: String) async throws -> String { fatalError("not used") }
    }

    @MainActor
    private func makeViewModel() -> (PhysicalBaselineViewModel, FakeProfileRepository) {
        let repository = FakeProfileRepository()
        return (PhysicalBaselineViewModel(profileRepository: repository), repository)
    }

    // MARK: - Criterion 2: CUT / BULK / MAINTENANCE boundary cases

    @MainActor
    func testTargetBelowCurrentIsCutProtocol() {
        let (viewModel, _) = makeViewModel()
        viewModel.currentWeightKg = 80
        viewModel.targetWeightKg = 75

        XCTAssertEqual(viewModel.weightGoalProtocol, .cut)
    }

    @MainActor
    func testTargetAboveCurrentIsBulkProtocol() {
        let (viewModel, _) = makeViewModel()
        viewModel.currentWeightKg = 70
        viewModel.targetWeightKg = 76

        XCTAssertEqual(viewModel.weightGoalProtocol, .bulk)
    }

    @MainActor
    func testTargetEqualToCurrentIsMaintenance() {
        let (viewModel, _) = makeViewModel()
        viewModel.currentWeightKg = 78.5
        viewModel.targetWeightKg = 78.5

        XCTAssertEqual(viewModel.weightGoalProtocol, .maintenance)
    }

    // MARK: - Criterion 4: unit toggle precision

    @MainActor
    func testTogglingUnitsAndBackPreservesOriginalValue() {
        let (viewModel, _) = makeViewModel()
        viewModel.currentWeightKg = 78.5

        viewModel.isMetric = false
        viewModel.isMetric = true

        XCTAssertEqual(viewModel.currentWeightKg, 78.5, accuracy: 0.0001)
    }

    @MainActor
    func testDisplayedWeightConvertsToImperialWithoutMutatingCanonicalValue() {
        let (viewModel, _) = makeViewModel()
        viewModel.currentWeightKg = 78.5
        viewModel.isMetric = false

        XCTAssertEqual(viewModel.displayedCurrentWeight, 173.06, accuracy: 0.01)
        // Canonical storage stays in kg regardless of display unit.
        XCTAssertEqual(viewModel.currentWeightKg, 78.5, accuracy: 0.0001)
    }

    @MainActor
    func testSettingDisplayedWeightInImperialConvertsBackToExactCanonicalKg() {
        let (viewModel, _) = makeViewModel()
        viewModel.isMetric = false

        viewModel.displayedCurrentWeight = 150

        viewModel.isMetric = true
        XCTAssertEqual(viewModel.currentWeightKg, 68.0389, accuracy: 0.001)
    }

    // MARK: - Criterion 6: persists to backend

    @MainActor
    func testSaveSendsCanonicalMetricValuesToRepository() async {
        let (viewModel, repository) = makeViewModel()
        viewModel.currentWeightKg = 78.5
        viewModel.targetWeightKg = 74
        viewModel.heightCm = 178
        viewModel.bodyFatPercent = 18

        let success = await viewModel.save()

        XCTAssertTrue(success)
        XCTAssertEqual(repository.savedRequest?.currentWeightKg, 78.5)
        XCTAssertEqual(repository.savedRequest?.goalWeightKg, 74)
        XCTAssertEqual(repository.savedRequest?.heightCm, 178)
        XCTAssertEqual(repository.savedRequest?.bodyFatPercent, 18)
    }

    @MainActor
    func testSaveReturnsFalseAndSetsErrorMessageOnFailure() async {
        let (viewModel, repository) = makeViewModel()
        repository.shouldThrow = true

        let success = await viewModel.save()

        XCTAssertFalse(success)
        XCTAssertNotNil(viewModel.saveErrorMessage)
    }
}
