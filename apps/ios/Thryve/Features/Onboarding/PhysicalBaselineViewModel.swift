import Foundation

/// Onboarding Step 01/02 (`docs/spec/idea.md`) — Current Weight, Target Goal
/// Weight, Height, and Est. Body Fat, with a live CUT/BULK/MAINTENANCE label
/// and a KG/CM ↔ LBS/IN unit toggle.
///
/// Canonical state is always stored in metric (kg/cm) — `isMetric` only
/// controls *display* conversion (Criterion 4: the toggle must not lose
/// precision). Converting a value for display and immediately converting a
/// new display value back never rounds the canonical value, unlike a naive
/// implementation that overwrites the stored value with a rounded
/// display-unit number on every toggle.
@Observable
@MainActor
final class PhysicalBaselineViewModel {
    enum WeightGoalProtocol: Equatable {
        case cut
        case bulk
        case maintenance

        var label: String {
            switch self {
            case .cut: "CUT PROTOCOL"
            case .bulk: "BULK PROTOCOL"
            case .maintenance: "MAINTENANCE"
            }
        }
    }

    private static let kgPerLb = 0.45359237
    private static let cmPerInch = 2.54

    private let profileRepository: ProfileRepository

    var isMetric = true
    var currentWeightKg: Double = 78.5
    var targetWeightKg: Double = 74.0
    var heightCm: Double = 183
    var bodyFatPercent: Int = 16

    private(set) var isSaving = false
    private(set) var saveErrorMessage: String?

    init(profileRepository: ProfileRepository) {
        self.profileRepository = profileRepository
    }

    // MARK: - Display conversion (Criterion 4)

    var displayedCurrentWeight: Double {
        get { isMetric ? currentWeightKg : currentWeightKg / Self.kgPerLb }
        set { currentWeightKg = isMetric ? newValue : newValue * Self.kgPerLb }
    }

    var displayedTargetWeight: Double {
        get { isMetric ? targetWeightKg : targetWeightKg / Self.kgPerLb }
        set { targetWeightKg = isMetric ? newValue : newValue * Self.kgPerLb }
    }

    var displayedHeight: Double {
        get { isMetric ? heightCm : heightCm / Self.cmPerInch }
        set { heightCm = isMetric ? newValue : newValue * Self.cmPerInch }
    }

    var weightUnitLabel: String { isMetric ? "KG" : "LBS" }
    var heightUnitLabel: String { isMetric ? "CM" : "IN" }

    var weightSliderRange: ClosedRange<Double> {
        isMetric ? 45...160 : (45 / Self.kgPerLb)...(160 / Self.kgPerLb)
    }

    var heightRange: ClosedRange<Double> {
        isMetric ? 120...230 : (120 / Self.cmPerInch)...(230 / Self.cmPerInch)
    }

    var bodyFatRange: ClosedRange<Int> { 4...45 }

    // MARK: - Criterion 1/3: steppers

    func incrementCurrentWeight() {
        displayedCurrentWeight = min(weightSliderRange.upperBound, displayedCurrentWeight + 0.5)
    }

    func decrementCurrentWeight() {
        displayedCurrentWeight = max(weightSliderRange.lowerBound, displayedCurrentWeight - 0.5)
    }

    func incrementTargetWeight() {
        displayedTargetWeight = min(weightSliderRange.upperBound, displayedTargetWeight + 0.5)
    }

    func decrementTargetWeight() {
        displayedTargetWeight = max(weightSliderRange.lowerBound, displayedTargetWeight - 0.5)
    }

    func incrementHeight() {
        displayedHeight = min(heightRange.upperBound, displayedHeight + 1)
    }

    func decrementHeight() {
        displayedHeight = max(heightRange.lowerBound, displayedHeight - 1)
    }

    func incrementBodyFat() {
        bodyFatPercent = min(bodyFatRange.upperBound, bodyFatPercent + 1)
    }

    func decrementBodyFat() {
        bodyFatPercent = max(bodyFatRange.lowerBound, bodyFatPercent - 1)
    }

    // MARK: - Criterion 2: CUT / BULK / MAINTENANCE

    var weightGoalProtocol: WeightGoalProtocol {
        if targetWeightKg < currentWeightKg { return .cut }
        if targetWeightKg > currentWeightKg { return .bulk }
        return .maintenance
    }

    var deltaText: String {
        let deltaKg = targetWeightKg - currentWeightKg
        let displayedDelta = isMetric ? deltaKg : deltaKg / Self.kgPerLb
        let sign = displayedDelta > 0 ? "+" : ""
        return "\(sign)\(String(format: "%.1f", displayedDelta)) \(weightUnitLabel) (\(weightGoalProtocol.label))"
    }

    // MARK: - Criterion 6: persistence

    func save() async -> Bool {
        isSaving = true
        saveErrorMessage = nil
        defer { isSaving = false }
        do {
            _ = try await profileRepository.updatePhysicalBaseline(
                UpdatePhysicalBaselineRequest(
                    currentWeightKg: currentWeightKg,
                    goalWeightKg: targetWeightKg,
                    heightCm: heightCm,
                    bodyFatPercent: Double(bodyFatPercent)
                )
            )
            return true
        } catch {
            saveErrorMessage = (error as? LocalizedError)?.errorDescription ?? "Failed to save your baseline."
            return false
        }
    }
}
