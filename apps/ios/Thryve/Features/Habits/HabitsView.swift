import SwiftUI

struct HabitsView: View {
    @State private var viewModel = HabitsViewModel()

    var body: some View {
        PlaceholderScreen(title: viewModel.title)
    }
}
