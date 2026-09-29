import CoreGraphics
import Foundation
import ImageIO
import UniformTypeIdentifiers

// Generates the 1024x1024 iOS app icon from the logo (no alpha channel, as
// the App Store requires). The shipped icon is the "cyan" variant (user's
// pick, 2026-09-29): the charcoal logo on the app's accent cyan #00DBE9.
//
// Usage (from apps/ios):
//   swift scripts/app-icon/make_icon.swift \
//     Thryve/Resources/Assets.xcassets/Logo.imageset/logo.png \
//     Thryve/Resources/Assets.xcassets/AppIcon.appiconset/AppIcon-1024.png cyan
//
// The source logo is only 360x512, so it's upscaled ~1.4x; re-run this with
// a larger logo (or an export from an SVG) for a sharper icon.
// Variants: light | dark (the splash screen's glow) | cyan
let args = CommandLine.arguments
let logoURL = URL(fileURLWithPath: args[1])
let outURL = URL(fileURLWithPath: args[2])
let variant = args[3]

let size = 1024
guard let source = CGImageSourceCreateWithURL(logoURL as CFURL, nil),
      let logo = CGImageSourceCreateImageAtIndex(source, 0, nil) else { fatalError("can't read logo") }

let space = CGColorSpace(name: CGColorSpace.sRGB)!
// noneSkipLast: opaque RGB — App Store icons must not have an alpha channel.
let ctx = CGContext(data: nil, width: size, height: size, bitsPerComponent: 8, bytesPerRow: 0,
                    space: space, bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue)!
ctx.interpolationQuality = .high

func rgb(_ hex: UInt32, _ alpha: CGFloat = 1) -> CGColor {
    CGColor(srgbRed: CGFloat((hex >> 16) & 0xFF) / 255, green: CGFloat((hex >> 8) & 0xFF) / 255,
            blue: CGFloat(hex & 0xFF) / 255, alpha: alpha)
}

let full = CGRect(x: 0, y: 0, width: size, height: size)
switch variant {
case "light":
    ctx.setFillColor(rgb(0xE2E2E6)); ctx.fill(full)
case "cyan":
    ctx.setFillColor(rgb(0x00DBE9)); ctx.fill(full)
default: // "dark" — the splash screen's look: near-black with a cyan/crimson glow
    ctx.setFillColor(rgb(0x0B0E13)); ctx.fill(full)
    let glow = CGGradient(colorsSpace: space,
                          colors: [rgb(0x00F0FF, 0.55), rgb(0xFF2A55, 0.28), rgb(0x0B0E13, 0)] as CFArray,
                          locations: [0, 0.45, 1])!
    let c = CGPoint(x: size / 2, y: size / 2)
    ctx.drawRadialGradient(glow, startCenter: c, startRadius: 0, endCenter: c, endRadius: CGFloat(size) * 0.48, options: [])
}

// Logo at ~70% of the canvas height, centred (keeps clear of iOS's rounded-corner mask).
let targetHeight = CGFloat(size) * 0.70
let scale = targetHeight / CGFloat(logo.height)
let w = CGFloat(logo.width) * scale
let rect = CGRect(x: (CGFloat(size) - w) / 2, y: (CGFloat(size) - targetHeight) / 2, width: w, height: targetHeight)
ctx.draw(logo, in: rect)

let out = ctx.makeImage()!
let dest = CGImageDestinationCreateWithURL(outURL as CFURL, UTType.png.identifier as CFString, 1, nil)!
CGImageDestinationAddImage(dest, out, nil)
guard CGImageDestinationFinalize(dest) else { fatalError("write failed") }
print("wrote \(outURL.path)")
