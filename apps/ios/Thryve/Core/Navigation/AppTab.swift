import Foundation

/// The 4-tab bottom bar's contents, in order — confirmed in
/// docs/spec/idea.md's "App launch flow & navigation".
///
/// Kept as plain data (not baked directly into `AppRootNavigation`'s view
/// body) so the order/icons/titles can be unit-tested without a UI-testing
/// framework — see ThryveTests/TabBarSmokeTests.swift.
enum AppTab: CaseIterable, Hashable {
    case workout
    case habits
    case diet
    case library
    case progress

    var title: String {
        switch self {
        case .workout: "Workout"
        case .habits: "Habits"
        case .diet: "Diet"
        case .library: "Library"
        case .progress: "Progress"
        }
    }

    /// SF Symbol mirroring idea.md's canonical Material icon name.
    var systemImage: String {
        switch self {
        case .workout: "dumbbell.fill" // fitness_center
        case .habits: "checkmark.circle.fill" // check_circle
        case .diet: "fork.knife" // Story 18-04
        case .library: "books.vertical.fill" // menu_book
        case .progress: "chart.line.uptrend.xyaxis" // insights
        }
    }
}
