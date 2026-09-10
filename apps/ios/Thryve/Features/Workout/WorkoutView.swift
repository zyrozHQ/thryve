import SwiftUI

struct WorkoutView: View {
    @State private var viewModel = WorkoutViewModel()

    var body: some View {
        PlaceholderScreen(title: viewModel.title)
    }
}
