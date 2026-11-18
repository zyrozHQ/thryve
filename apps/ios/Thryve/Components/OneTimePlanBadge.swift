import SwiftUI

/// Story 17-02 — marks a date whose workout is its own one-time plan rather
/// than the weekday's weekly plan (Dashboard card, Today's list, date editor).
struct OneTimePlanBadge: View {
    var body: some View {
        Text("ONE-TIME PLAN")
            .font(.thryveLabelCaps)
            .foregroundStyle(Color.thryveOnPrimaryContainer)
            .padding(.horizontal, Spacing.sm)
            .padding(.vertical, Spacing.xs)
            .background(Color.thryvePrimaryContainer)
            .clipShape(Capsule())
            .accessibilityLabel("One-time plan for this date")
    }
}
