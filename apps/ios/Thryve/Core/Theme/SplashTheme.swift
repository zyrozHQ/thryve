import SwiftUI

/// Splash-only color/font tokens, ported directly from `docs/ui/splash.html`
/// (the "cyber-tactical" boot-sequence design). Deliberately kept separate
/// from `Color+Theme.swift`/`Font+Theme.swift`'s app-wide tokens — per
/// docs/spec/idea.md's "Splash-only flourish" note, the tactical grid,
/// scan-line sweep, crimson accent, and Share Tech Mono font are a one-off
/// launch-screen flourish, not part of the core in-app design system.
enum SplashTheme {
    static let black = Color(hex: 0x07090B)
    static let base = Color(hex: 0x0B0E13)
    static let card = Color(hex: 0x161B22)
    static let border = Color(hex: 0x232B35)
    static let muted = Color(hex: 0x738094)
    /// Same #00F0FF as `Color.thryvePrimaryContainer` — the core system
    /// already uses this exact cyan, so this just aliases it rather than
    /// redefining the same value twice.
    static let cyan = Color.thryvePrimaryContainer
    static let crimson = Color(hex: 0xFF2A55)
}

extension Font {
    static func splashBebas(_ size: CGFloat) -> Font {
        .custom("BebasNeue-Regular", size: size)
    }

    static func splashMono(_ size: CGFloat) -> Font {
        .custom("ShareTechMono-Regular", size: size)
    }
}
