import SwiftUI

/// A 180pt full-bleed Habits-list row — exact port of `docs/ui/HabbitList.html`:
/// a horizontal tonal gradient background, the habit's icon bled off the
/// trailing edge at 10% opacity/120pt, a `STREAK: N DAYS` eyebrow, the habit
/// name in 48pt Bebas Neue, and a `DAILY @ HH:MM` (or selected-days)
/// schedule line — same structural pattern as `ExerciseRowCard`.
///
/// Deliberately does NOT port the mockup's colored underline bar under each
/// row (varying width per row) — that's confirmed purely decorative and
/// dropped from the design entirely per `docs/spec/spec.md#08--habits-tab-gap-closing`,
/// the same way Library's per-category tag coloring was dropped despite the
/// Library mockup showing it (Story 02-02).
///
/// `habit.streak` is always 0 for now — the backend stubs it until Epic 04
/// lands real per-day streak calculation (`docs/spec/spec.md#07`).
struct HabitRowCard: View {
    let habit: Habit
    let alternate: Bool

    var body: some View {
        ZStack(alignment: .leading) {
            LinearGradient(
                colors: alternate
                    ? [Color.thryveSurfaceContainerLowest, Color.thryveSurfaceContainerLow]
                    : [Color.thryveSurfaceContainerLow, Color.thryveSurfaceContainerLowest],
                startPoint: .leading,
                endPoint: .trailing
            )

            bleedingIcon

            VStack(alignment: .leading, spacing: 0) {
                Text(habit.repeat == .once ? "ONE TIME" : "STREAK: \(habit.streak) DAYS")
                    .font(.thryveLabelCaps)
                    .tracking(2)
                    .foregroundStyle(Color.thryvePrimaryContainer)
                    .padding(.bottom, Spacing.xs)
                Text(habit.name.uppercased())
                    .font(.thryveDisplayLarge)
                    .tracking(-1.5)
                    .foregroundStyle(.white)
                    .lineLimit(2)
                    .minimumScaleFactor(0.5)
                Text(scheduleLine)
                    .font(.thryveLabelCaps)
                    .foregroundStyle(Color.thryveOnSurfaceVariant)
                    .padding(.top, Spacing.xs)
                // Story 19-01 — the habit's target or note ("3.5 L").
                if let note = habit.note, !note.isEmpty {
                    Text(note)
                        .font(.thryveBodyMedium)
                        .foregroundStyle(Color.thryveAccent)
                }
            }
            .padding(.horizontal, Spacing.containerMargin)
        }
        .frame(height: 180)
        .frame(maxWidth: .infinity)
        .overlay(alignment: .bottom) {
            Rectangle().fill(Color.thryvePrimaryContainer.opacity(0.1)).frame(height: 1)
        }
        .clipped()
    }

    private var bleedingIcon: some View {
        HStack {
            Spacer()
            Image(systemName: habit.icon.systemImageName)
                .font(.system(size: 120))
                .foregroundStyle(Color.thryvePrimaryContainer)
                .opacity(0.1)
                .offset(x: 24)
        }
        .frame(height: 180)
        .allowsHitTesting(false)
    }

    private var scheduleLine: String {
        switch habit.repeat {
        case .daily:
            "DAILY @ \(habit.timeOfDay)"
        case .specificDays:
            "\((habit.selectedDays ?? []).map(\.abbreviation).joined(separator: ", ")) @ \(habit.timeOfDay)"
        case .once:
            "\(HabitDateLabel.text(for: habit.date)) @ \(habit.timeOfDay)"
        }
    }
}
