import SwiftUI

/// Ports docs/spec/design-system.md's type scale. Bebas Neue (headlines/
/// display/stat values), Hanken Grotesk (body), and JetBrains Mono (labels)
/// are all bundled — see project.yml's `UIAppFonts` and Resources/Fonts.
extension Font {
    static let thryveDisplayLarge = Font.custom("BebasNeue-Regular", size: 48)
    static let thryveHeadlineLarge = Font.custom("BebasNeue-Regular", size: 32)
    static let thryveHeadlineMedium = Font.custom("BebasNeue-Regular", size: 24)
    static let thryveStatValue = Font.custom("BebasNeue-Regular", size: 40)
    static let thryveBodyMedium = Font.custom("HankenGrotesk-Regular", size: 16)
    static let thryveBodyLarge = Font.custom("HankenGrotesk-Medium", size: 18)
    static let thryveLabelCaps = Font.custom("JetBrainsMono-Bold", size: 12)
}
