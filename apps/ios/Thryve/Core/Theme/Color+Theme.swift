import SwiftUI

/// Ports docs/spec/design-system.md's dark-theme color tokens — only what
/// this story's placeholder screens need; extend as real screens land.
extension Color {
    static let thryveSurface = Color(hex: 0x111316)
    static let thryveSurfaceContainer = Color(hex: 0x1E2023)
    static let thryveOnSurface = Color(hex: 0xE2E2E6)
    static let thryveOnSurfaceVariant = Color(hex: 0xB9CACB)
    static let thryvePrimaryContainer = Color(hex: 0x00F0FF) // cyan
    static let thryveSecondaryContainer = Color(hex: 0xC3F400) // volt-green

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
