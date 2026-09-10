import SwiftUI

struct LibraryView: View {
    @State private var viewModel = LibraryViewModel()

    var body: some View {
        PlaceholderScreen(title: viewModel.title)
    }
}
