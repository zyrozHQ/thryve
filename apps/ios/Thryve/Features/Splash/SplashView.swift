import SwiftUI

/// The "boot sequence" launch screen shown on every app launch — see
/// docs/spec/idea.md's "5. Splash" pillar and docs/ui/splash.html for the
/// exact reference design this ports (fonts, colors, animations).
struct SplashView: View {
    let onFinished: () -> Void

    private struct BootStep {
        let status: String
        let percent: Double
    }

    private let steps: [BootStep] = [
        BootStep(status: "CALIBRATING BIOMETRICS...", percent: 0.42),
        BootStep(status: "ESTABLISHING SECURE PROTOCOLS...", percent: 0.68),
        BootStep(status: "LOADING NEURAL ENGINE...", percent: 0.89),
        BootStep(status: "SYSTEM READY // INITIATING...", percent: 1.0),
    ]

    @State private var stepIndex = 0
    @State private var scanLineOffset: CGFloat = -0.2
    @State private var auraPulse = false
    @State private var spinnerAngle: Double = 0

    var body: some View {
        GeometryReader { geometry in
            ZStack {
                SplashTheme.base.ignoresSafeArea()
                tacticalGrid
                radialGlow
                vignette
                scanLine(in: geometry)

                VStack(spacing: 0) {
                    Spacer()
                    brandHero
                    Spacer()
                    bootLoaderFooter
                        .padding(.bottom, Spacing.xl)
                }
                .padding(.horizontal, Spacing.containerMargin)
            }
        }
        .ignoresSafeArea()
        .task {
            withAnimation(.linear(duration: 6).repeatForever(autoreverses: false)) {
                scanLineOffset = 1.2
            }
            withAnimation(.easeInOut(duration: 1.9).repeatForever(autoreverses: true)) {
                auraPulse = true
            }
            withAnimation(.linear(duration: 1).repeatForever(autoreverses: false)) {
                spinnerAngle = 360
            }
            await runBootSequence()
        }
    }

    // MARK: - Ambient effects

    private var tacticalGrid: some View {
        Canvas { context, size in
            let spacing: CGFloat = 28
            var x: CGFloat = 0
            while x < size.width {
                context.stroke(Path { $0.move(to: CGPoint(x: x, y: 0)); $0.addLine(to: CGPoint(x: x, y: size.height)) }, with: .color(.white.opacity(0.04)))
                x += spacing
            }
            var y: CGFloat = 0
            while y < size.height {
                context.stroke(Path { $0.move(to: CGPoint(x: 0, y: y)); $0.addLine(to: CGPoint(x: size.width, y: y)) }, with: .color(.white.opacity(0.04)))
                y += spacing
            }
        }
        .allowsHitTesting(false)
    }

    private var radialGlow: some View {
        RadialGradient(
            colors: [SplashTheme.cyan.opacity(0.09), SplashTheme.crimson.opacity(0.05), .clear],
            center: UnitPoint(x: 0.5, y: 0.42),
            startRadius: 0,
            endRadius: 340
        )
        .allowsHitTesting(false)
    }

    private var vignette: some View {
        RadialGradient(
            colors: [.clear, SplashTheme.black.opacity(0.75)],
            center: .center,
            startRadius: 220,
            endRadius: 460
        )
        .allowsHitTesting(false)
    }

    private func scanLine(in geometry: GeometryProxy) -> some View {
        LinearGradient(colors: [.clear, SplashTheme.cyan, .clear], startPoint: .leading, endPoint: .trailing)
            .frame(height: 3)
            .shadow(color: SplashTheme.cyan, radius: 6)
            .offset(y: scanLineOffset * geometry.size.height)
            .allowsHitTesting(false)
    }

    // MARK: - Brand hero

    private var brandHero: some View {
        VStack(spacing: Spacing.md) {
            apertureLogo

            VStack(spacing: Spacing.sm) {
                Text("THRYVE HABBIT")
                    .font(.splashBebas(38))
                    .tracking(6)
                    .foregroundStyle(.white)
                    .shadow(color: .black.opacity(0.9), radius: 8, y: 4)

                accentDivider

                (
                    Text("TACTICAL STRENGTH ")
                        + Text("&").foregroundColor(SplashTheme.crimson).fontWeight(.bold)
                        + Text(" HABIT PROTOCOL")
                )
                .font(.splashMono(11))
                .tracking(3)
                .foregroundStyle(SplashTheme.muted)
            }
        }
    }

    private var apertureLogo: some View {
        ZStack {
            Circle()
                .stroke(SplashTheme.cyan.opacity(0.15), style: StrokeStyle(lineWidth: 1, dash: [5, 5]))
                .frame(width: 260, height: 260)
            Circle()
                .stroke(SplashTheme.crimson.opacity(0.15), lineWidth: 1)
                .frame(width: 210, height: 210)

            cornerGuides

            Circle()
                .fill(
                    RadialGradient(
                        colors: [SplashTheme.cyan.opacity(0.18), SplashTheme.crimson.opacity(0.12), .clear],
                        center: .center,
                        startRadius: 0,
                        endRadius: 90
                    )
                )
                .frame(width: 176, height: 176)
                .blur(radius: 12)

            Image("Logo")
                .resizable()
                .scaledToFit()
                .frame(width: 150, height: 150)
                .shadow(color: SplashTheme.cyan.opacity(auraPulse ? 0.45 : 0.25), radius: auraPulse ? 28 : 15)
                .shadow(color: SplashTheme.crimson.opacity(auraPulse ? 0.3 : 0.15), radius: auraPulse ? 50 : 35)
        }
    }

    private var cornerGuides: some View {
        let offset: CGFloat = 118
        return ForEach(0..<4, id: \.self) { index in
            CornerGuide()
                .stroke(SplashTheme.cyan.opacity(0.4), lineWidth: 2)
                .frame(width: 12, height: 12)
                .rotationEffect(.degrees(Double(index) * 90))
                .offset(
                    x: index == 0 || index == 3 ? -offset : offset,
                    y: index == 0 || index == 1 ? -offset : offset
                )
        }
    }

    private var accentDivider: some View {
        HStack(spacing: Spacing.sm) {
            LinearGradient(colors: [.clear, SplashTheme.cyan], startPoint: .leading, endPoint: .trailing)
                .frame(height: 1)
            Rectangle()
                .fill(SplashTheme.crimson)
                .frame(width: 6, height: 6)
                .rotationEffect(.degrees(45))
                .shadow(color: SplashTheme.crimson, radius: 4)
            LinearGradient(colors: [SplashTheme.cyan, .clear], startPoint: .leading, endPoint: .trailing)
                .frame(height: 1)
        }
        .frame(width: 190)
    }

    // MARK: - Boot loader footer

    private var bootLoaderFooter: some View {
        VStack(spacing: Spacing.sm) {
            HStack {
                HStack(spacing: Spacing.xs) {
                    Image(systemName: "arrow.triangle.2.circlepath")
                        .font(.system(size: 12))
                        .foregroundStyle(SplashTheme.cyan)
                        .rotationEffect(.degrees(spinnerAngle))
                    Text(currentStep.status)
                        .font(.splashMono(10))
                        .tracking(1.5)
                        .foregroundStyle(.white.opacity(0.85))
                }
                Spacer()
                Text("\(Int(currentStep.percent * 100))%")
                    .font(.splashMono(11))
                    .fontWeight(.semibold)
                    .foregroundStyle(SplashTheme.cyan)
            }

            progressTrack

            HStack {
                Text("MEM: SECURE // 64-BIT")
                Spacer()
                Text("CORE SYNCHRONIZED").foregroundStyle(SplashTheme.cyan.opacity(0.8))
                Spacer()
                Text("NODE: [01_US_WEST]")
            }
            .font(.splashMono(9))
            .tracking(1.5)
            .foregroundStyle(SplashTheme.muted.opacity(0.7))
            .padding(.top, Spacing.xs)
            .overlay(alignment: .top) {
                Rectangle().fill(SplashTheme.border.opacity(0.4)).frame(height: 1)
            }
        }
    }

    private var progressTrack: some View {
        GeometryReader { geometry in
            ZStack(alignment: .leading) {
                RoundedRectangle(cornerRadius: 4)
                    .fill(SplashTheme.card.opacity(0.9))
                    .overlay(RoundedRectangle(cornerRadius: 4).stroke(SplashTheme.border.opacity(0.7), lineWidth: 1))

                RoundedRectangle(cornerRadius: 4)
                    .fill(LinearGradient(colors: [SplashTheme.crimson, SplashTheme.cyan, SplashTheme.cyan], startPoint: .leading, endPoint: .trailing))
                    .frame(width: geometry.size.width * currentStep.percent)
                    .shadow(color: SplashTheme.cyan.opacity(0.7), radius: 5)
            }
        }
        .frame(height: 8)
    }

    private var currentStep: BootStep {
        steps[min(stepIndex, steps.count - 1)]
    }

    private func runBootSequence() async {
        for index in steps.indices {
            withAnimation(.easeOut(duration: 0.3)) {
                stepIndex = index
            }
            try? await Task.sleep(for: .milliseconds(500))
        }
        onFinished()
    }
}

/// One right-angle corner bracket — the "precision guide" marks framing the
/// aperture logo.
private struct CornerGuide: Shape {
    func path(in rect: CGRect) -> Path {
        var path = Path()
        path.move(to: CGPoint(x: 0, y: rect.height))
        path.addLine(to: .zero)
        path.addLine(to: CGPoint(x: rect.width, y: 0))
        return path
    }
}
