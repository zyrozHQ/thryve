import SwiftUI

/// Ports docs/spec/design-system.md's dark-theme color tokens — only what
/// screens built so far need; extend as real screens land.
extension Color {
    static let thryveSurface = Color(hex: 0x111316)
    static let thryveSurfaceContainerLowest = Color(hex: 0x0C0E11)
    static let thryveSurfaceContainerLow = Color(hex: 0x1A1C1F)
    static let thryveSurfaceContainer = Color(hex: 0x1E2023)
    static let thryveSurfaceContainerHigh = Color(hex: 0x282A2D)
    static let thryveSurfaceContainerHighest = Color(hex: 0x333538)
    static let thryveOnSurface = Color(hex: 0xE2E2E6)
    static let thryveOnSurfaceVariant = Color(hex: 0xB9CACB)
    static let thryveOutline = Color(hex: 0x849495)
    static let thryveOutlineVariant = Color(hex: 0x3B494B) // subtle card borders
    static let thryvePrimaryContainer = Color(hex: 0x00F0FF) // cyan
    static let thryveOnPrimary = Color(hex: 0x00363A)
    static let thryveOnPrimaryContainer = Color(hex: 0x006970)
    static let thryvePrimaryFixedDim = Color(hex: 0x00DBE9) // slightly deeper cyan, used for wordmarks
    static let thryveSecondaryContainer = Color(hex: 0xC3F400) // volt-green
    static let thryveTertiaryFixedDim = Color(hex: 0xFFB2BF) // pink, e.g. body-fat %

    /// Canonical active-tab tint per docs/spec/idea.md (volt-green pill,
    /// the majority pattern across the Stitch source's inconsistent icons).
    static let thryveAccent = thryveSecondaryContainer
}

extension Color {
    init(hex: UInt, alpha: Double = 1) {
        self.init(
            .sRGB,
            red: Double((hex >> 16) & 0xFF) / 255,
            green: Double((hex >> 8) & 0xFF) / 255,
            blue: Double(hex & 0xFF) / 255,
            opacity: alpha
        )
    }
}
