import Foundation

/// Story 11-01 — the Weight Log screen: today's entry (log it once, then
/// correct it in place) and past entries, read-only. Kilograms only.
@Observable
@MainActor
final class WeightLogViewModel {
    /// Upper bound matching the backend's validation.
    static let maxWeightKg = 500.0

    private let weightLogRepository: WeightLogRepository
    private let now: () -> Date

    private(set) var todayEntry: WeightLog?
    /// Past entries only, newest first.
    private(set) var history: [WeightLog] = []
    private(set) var isLoading = false
    private(set) var isSaving = false
    private(set) var isEditing = false
    private(set) var errorMessage: String?
    var weightInput = ""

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

    private var todayString: String { Self.dateFormatter.string(from: now()) }

    /// Criterion 2/3: the field shows until today is logged, and again
    /// while editing it.
    var showsEntryField: Bool { todayEntry == nil || isEditing }

    func onAppear() async {
        isLoading = true
        defer { isLoading = false }
        do {
            let logs = try await weightLogRepository.fetchWeightLogs()
            let today = todayString
            todayEntry = logs.first { $0.date == today }
            // The backend never holds future entries; filtering to
            // strictly-earlier dates keeps history honest regardless.
            history = logs.filter { $0.date < today }
            errorMessage = nil
        } catch {
            errorMessage = "Couldn't load your weight log."
        }
    }

    func startEditing() {
        guard let todayEntry else { return }
        weightInput = Self.format(todayEntry.weightKg)
        errorMessage = nil
        isEditing = true
    }

    func cancelEditing() {
        isEditing = false
        weightInput = ""
        errorMessage = nil
    }

    /// Criteria 2/3/6 — logs or corrects today's weight. Invalid input is
    /// rejected before any request; a failed save keeps the typed value.
    func save() async {
        guard !isSaving else { return }
        guard let weightKg = Self.parse(weightInput) else {
            errorMessage = "Enter your weight in kg (above 0, up to \(Int(Self.maxWeightKg)))."
            return
        }
        isSaving = true
        defer { isSaving = false }
        do {
            todayEntry = try await weightLogRepository.logTodayWeight(weightKg)
            isEditing = false
            weightInput = ""
            errorMessage = nil
        } catch {
            errorMessage = "Couldn't save your weight. Try again."
        }
    }

    /// Accepts a decimal comma too (common on regional keyboards).
    private static func parse(_ input: String) -> Double? {
        let normalized = input.trimmingCharacters(in: .whitespaces).replacingOccurrences(of: ",", with: ".")
        guard let value = Double(normalized), value > 0, value <= maxWeightKg else { return nil }
        return value
    }

    /// "82" rather than "82.0"; otherwise up to one decimal place as typed.
    static func format(_ weightKg: Double) -> String {
        weightKg.truncatingRemainder(dividingBy: 1) == 0 ? String(Int(weightKg)) : String(weightKg)
    }
}
