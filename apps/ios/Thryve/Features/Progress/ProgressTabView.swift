import SwiftUI

/// Named `ProgressTabView` (not `ProgressView`) to avoid shadowing SwiftUI's
/// own built-in `ProgressView` (the spinner).
struct ProgressTabView: View {
    @State private var viewModel = ProgressTabViewModel()

    var body: some View {
        PlaceholderScreen(title: viewModel.title)
    }
}
