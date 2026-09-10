# 01-01 — Splash Screen

## What was done
Built the "boot sequence" launch screen and the Splash → Onboarding vs. Splash → Main routing it drives — the first piece of Epic 01 (Onboarding), and the first story to touch `AppRootView` since Story 00-04 scaffolded it as a placeholder.

The routing decision itself lives in a new `AppRootViewModel` (`@Observable @MainActor`), deliberately separate from the animated `SplashView` so it's unit-testable without waiting through a real boot animation: `splashDidFinish()` checks a persisted `OnboardingStatusStore` flag and routes to `.onboarding` or `.main`; `completeOnboarding()` sets that flag (`UserDefaults`-backed) and routes to `.main`. Since Stories 01-02/01-03 (onboarding's real content) don't exist yet, a minimal `OnboardingPlaceholderView` with a "Continue" button stands in — just enough to exercise the full routing loop live on-device (fresh install → Splash → Onboarding placeholder → tap Continue → Main; relaunch → Splash → straight to Main), rather than leaving Criteria 3/4 unverifiable until 01-02/01-03 land.

The visual design went through two corrections after the user supplied a reference file (`docs/ui/splash.html`, a Tailwind-based HTML mockup of the exact "cyber-tactical" boot sequence): first, matching the fonts/colors/animations described there (bundled the real Bebas Neue and Share Tech Mono TTF files — downloaded from Google Fonts' static CDN since no font files existed in the repo yet — added a `SplashTheme` with the exact hex palette from the HTML, and rebuilt the layout: aperture rings, corner guides, scan-line sweep, aura-pulsing logo glow, gradient/glowing progress bar, cycling boot-status text, and the bottom MEM/CORE/NODE status row); second, the logo itself — initially an SF Symbol placeholder, which the user flagged as not matching — replaced with the actual Spartan-helmet-and-kettlebell artwork referenced in the HTML (downloaded and bundled as a proper Xcode asset catalog image). Both rounds were verified live on the connected device per the project's real-device-only policy, with final visual confirmation from the user.

## Affected files
- `apps/ios/Thryve/App/AppRootViewModel.swift` — new; owns `AppLaunchState` (`.splash`/`.onboarding`/`.main`) and the routing logic
- `apps/ios/Thryve/App/AppRootView.swift` — now switches on `AppRootViewModel.launchState` instead of always showing the tab shell
- `apps/ios/Thryve/App/AppEnvironment.swift` — added `onboardingStatusStore: OnboardingStatusStore`
- `apps/ios/Thryve/Core/Persistence/OnboardingStatusStore.swift` — new folder; protocol + `UserDefaults`-backed concrete store (local-only flag, no backend tracking per Out of Scope)
- `apps/ios/Thryve/Features/Splash/SplashView.swift` — the boot-sequence screen: wordmark, tagline, aperture-ring logo, accent divider, animated progress bar + cycling status lines, scan-line sweep, bottom status row
- `apps/ios/Thryve/Features/Onboarding/OnboardingPlaceholderView.swift` — new; temporary stand-in for Stories 01-02/01-03, exists solely to make this story's routing fully exercisable live
- `apps/ios/Thryve/Core/Theme/SplashTheme.swift` — new; splash-only color palette (ported from `docs/ui/splash.html`'s cyber-tactical tokens) + `Font.splashBebas`/`splashMono` helpers, kept separate from the app-wide `Color+Theme.swift`/`Font+Theme.swift` per `docs/spec/idea.md`'s "Splash-only flourish" note
- `apps/ios/Thryve/Core/Theme/Font+Theme.swift` — `thryveHeadlineLarge` now uses the real bundled Bebas Neue (it's the app-wide headline font per `docs/spec/design-system.md`, not splash-exclusive) instead of a system-font placeholder
- `apps/ios/Thryve/Resources/Fonts/{BebasNeue-Regular,ShareTechMono-Regular}.ttf` — new; real font files downloaded from Google Fonts' static CDN
- `apps/ios/Thryve/Resources/Assets.xcassets/` — new asset catalog: `Logo.imageset` (the real Spartan-helmet-and-kettlebell artwork from `docs/ui/splash.html`) and a placeholder empty `AppIcon.appiconset` (actool requires one to exist once any asset catalog is present)
- `apps/ios/project.yml` — added `UIAppFonts` (both TTF filenames) to Info.plist properties
- `apps/ios/ThryveTests/AppRootViewModelTests.swift` — new; the story's Testing Task, both routing branches plus the persistence path, against a fake `OnboardingStatusStore`
- `docs/ui/splash.html` — added by the user; the reference design this story ports fonts/colors/animation from

## Changelog
- Built `AppRootViewModel`, `OnboardingStatusStore`, `SplashView` (first pass, SF Symbol logo + system-font placeholders), `OnboardingPlaceholderView`; wired into `AppRootView`/`AppEnvironment`
- `xcodebuild build-for-testing -destination generic/platform=iOS` → clean; `xcodebuild test` on-device → 6/6 (3 new `AppRootViewModelTests` + the existing 3 `TabBarSmokeTests`)
- Live device verification: fresh install → Splash → Onboarding placeholder → Continue → Main tab shell; relaunch → Splash → straight to Main (flag persisted) — confirmed via `pnpm run ios:run`'s live console streaming and the user's own observation
- User supplied `docs/ui/splash.html` and flagged the first-pass splash as not matching — reworked to the exact reference: downloaded real `BebasNeue-Regular.ttf`/`ShareTechMono-Regular.ttf` from Google Fonts' static CDN (`gwfh.mranftl.com`'s API to resolve the direct `fonts.gstatic.com` TTF URLs, since the CSS2 API only serves woff/woff2/eot depending on User-Agent, none of which iOS's `UIAppFonts` can load), extracted their exact PostScript names via manual `sfnt` `name`-table parsing (no `fontTools` available), registered both in `project.yml`'s `UIAppFonts`, added `SplashTheme` with the HTML's exact hex palette, and rebuilt `SplashView`'s layout to match (aperture rings, corner guides, scan-line, aura pulse, gradient progress bar, status row)
- Also updated the app-wide `thryveHeadlineLarge` to use the now-bundled real Bebas Neue, since design-system.md documents it as the app-wide headline font, not splash-exclusive
- Hit a build error adding the logo as an asset catalog: `actool` requires an `AppIcon` icon set to exist once any `.xcassets` catalog is present in the target — added an empty placeholder `AppIcon.appiconset`
- User flagged the logo itself (an SF Symbol placeholder) as not matching — downloaded the actual Spartan-helmet-and-kettlebell PNG referenced in `docs/ui/splash.html`'s `<img src>`, bundled it as `Assets.xcassets/Logo.imageset`, swapped `SplashView`'s `Image(systemName:)` for `Image("Logo")`
- Live device re-verification after both rounds — user confirmed the final result matches
- A transient "The app terminated with the exit code 0" appeared mid-session after a `pnpm run ios:run`; investigated (checked for device crash logs, found none) — resolved once the user confirmed they'd simply closed the app themselves; not a real bug, no code changes made for it

## Tests
- `6/6` XCTest passing on the connected physical device (`AppRootViewModelTests`: first-launch → onboarding, returning-launch → main, completing onboarding persists + routes; `TabBarSmokeTests`, unchanged from Story 00-04)
- `xcodebuild build-for-testing -destination generic/platform=iOS` — clean compile
- Live device verification (both the routing logic and, after two rework rounds, the visual design) — user-confirmed final match against `docs/ui/splash.html`

## Follow-ups
- `OnboardingPlaceholderView` is a temporary stand-in — Story 01-02 (Physical Baseline & Weight Goals) and 01-03 (Health Sync) replace it with the real onboarding flow, and 01-03 (the last onboarding step) takes over calling `AppRootViewModel.completeOnboarding()` from the placeholder's "Continue" button.
- The splash's ambient effects are a simplified approximation of `docs/ui/splash.html`'s CSS (tactical grid via a plain `Canvas`, glow/vignette via `RadialGradient`, no exact easing-curve match to the original's `cubic-bezier` timings) — acceptable since the user confirmed the result matches well, but a pixel-perfect pass could still tighten timing/blur values later if desired.
- `Orbitron` (declared in the reference HTML's font trio but not actually used by any visible text in it) wasn't bundled — only Bebas Neue and Share Tech Mono, which the markup actually renders text in.
- The placeholder `AppIcon.appiconset` has no actual icon image yet — the app currently has no real home-screen icon. Add one whenever the project has real app-icon artwork; not blocking for device-only dev builds.
- Font files were sourced by hand (Google Fonts CDN + a third-party helper API to resolve direct TTF links, plus manual `sfnt` name-table parsing for PostScript names, since no `fontTools`/similar was available in this environment) — fine as a one-off, but worth remembering if more custom fonts are needed later (Hanken Grotesk, JetBrains Mono are still pending per Story 00-04's follow-ups).

## Related
- Depends on [00-04 — iOS App Shell & 4-Tab Navigation](./00-04-ios-app-shell-navigation.md)
