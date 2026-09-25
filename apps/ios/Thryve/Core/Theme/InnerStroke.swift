import SwiftUI

/// Ports `docs/ui/excercise-planner.html`'s `.inner-stroke` utility
/// (`box-shadow: inset 0 0 0 1px rgba(255,255,255,0.1)`) — a subtle 1px
/// inner highlight used throughout that reference on cards, day chips, and
/// stat cells.
extension View {
    func innerStroke(cornerRadius: CGFloat) -> some View {
        overlay {
            RoundedRectangle(cornerRadius: cornerRadius)
                .strokeBorder(Color.white.opacity(0.1), lineWidth: 1)
        }
    }
}
