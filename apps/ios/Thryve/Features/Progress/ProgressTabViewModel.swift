import Foundation

/// Empty placeholder for now — real state/intents land with Epic 08/09.
/// Named `ProgressTab*` (not `Progress*`) to avoid shadowing SwiftUI's own
/// built-in `ProgressView` (the spinner).
@Observable
@MainActor
final class ProgressTabViewModel {
    let title = "Progress"
}
