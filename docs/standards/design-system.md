---
name: Thryve Habbit
colors:
  surface: '#111316'
  surface-dim: '#111316'
  surface-bright: '#37393d'
  surface-container-lowest: '#0c0e11'
  surface-container-low: '#1a1c1f'
  surface-container: '#1e2023'
  surface-container-high: '#282a2d'
  surface-container-highest: '#333538'
  on-surface: '#e2e2e6'
  on-surface-variant: '#b9cacb'
  inverse-surface: '#e2e2e6'
  inverse-on-surface: '#2f3034'
  outline: '#849495'
  outline-variant: '#3b494b'
  surface-tint: '#00dbe9'
  primary: '#dbfcff'
  on-primary: '#00363a'
  primary-container: '#00f0ff'
  on-primary-container: '#006970'
  inverse-primary: '#006970'
  secondary: '#ffffff'
  on-secondary: '#283500'
  secondary-container: '#c3f400'
  on-secondary-container: '#556d00'
  tertiary: '#fff3f4'
  on-tertiary: '#660027'
  tertiary-container: '#ffcdd4'
  on-tertiary-container: '#ba0f50'
  error: '#ffb4ab'
  on-error: '#690005'
  error-container: '#93000a'
  on-error-container: '#ffdad6'
  primary-fixed: '#7df4ff'
  primary-fixed-dim: '#00dbe9'
  on-primary-fixed: '#002022'
  on-primary-fixed-variant: '#004f54'
  secondary-fixed: '#c3f400'
  secondary-fixed-dim: '#abd600'
  on-secondary-fixed: '#161e00'
  on-secondary-fixed-variant: '#3c4d00'
  tertiary-fixed: '#ffd9de'
  tertiary-fixed-dim: '#ffb2bf'
  on-tertiary-fixed: '#3f0016'
  on-tertiary-fixed-variant: '#90003b'
  background: '#111316'
  on-background: '#e2e2e6'
  surface-variant: '#333538'
typography:
  display-lg:
    fontFamily: Bebas Neue
    fontSize: 48px
    fontWeight: '400'
    lineHeight: 48px
    letterSpacing: 0.02em
  headline-lg:
    fontFamily: Bebas Neue
    fontSize: 32px
    fontWeight: '400'
    lineHeight: 36px
    letterSpacing: 0.03em
  headline-md:
    fontFamily: Bebas Neue
    fontSize: 24px
    fontWeight: '400'
    lineHeight: 28px
    letterSpacing: 0.03em
  body-lg:
    fontFamily: Hanken Grotesk
    fontSize: 18px
    fontWeight: '500'
    lineHeight: 26px
  body-md:
    fontFamily: Hanken Grotesk
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  label-caps:
    fontFamily: JetBrains Mono
    fontSize: 12px
    fontWeight: '700'
    lineHeight: 16px
  stat-value:
    fontFamily: Bebas Neue
    fontSize: 40px
    fontWeight: '400'
    lineHeight: 40px
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  unit: 4px
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 40px
  container-margin: 20px
  gutter: 12px
---

## Brand & Style

The design system is engineered for a high-performance lifestyle, bridging the gap between intense athletic training and mindful habit formation. The brand personality is **motivating, precise, and high-energy**, designed to evoke a "flow state" where users feel both challenged and supported.

The visual style is **High-Contrast Modern with Neo-Brutalist influences**. It utilizes deep, immersive backgrounds to allow vibrant functional colors to "pop," creating a clear hierarchy of action. The interface relies on structural integrity—heavy borders are avoided in favor of tonal layering, but typography is used aggressively to convey strength and urgency. It is optimized for quick interactions in high-motion environments (like a gym) while maintaining the clarity needed for morning habit reviews.

## Colors

The palette is built on a "Dark Mode First" philosophy to minimize eye strain and maximize the vibrance of data visualizations.

- **Primary (Electric Blue):** Used for active workout states, primary action buttons, and "Personal Gym" milestones.
- **Secondary (Volt Green):** Reserved for "Success" states, completed sets, and positive habit streaks. It signifies "Go."
- **Tertiary (Coral/Purple):** Used for categorization within the habit tracker—Coral for health/nutrition, Purple for mindfulness/rest.
- **Neutral:** A deep charcoal (#111316) serves as the foundation, with lighter grey variants (#1E2126, #2C3036) used for card surfaces and containers.
- **Accent (High-Contrast):** Pure white is used for primary text to ensure maximum readability against dark backgrounds.

## Typography

This design system uses a triple-font strategy to balance impact with utility:

1.  **Headlines (Bebas Neue):** A bold, condensed sans-serif that evokes vintage athletic posters and modern sports broadcasts. Use this for all major titles and large metric displays.
2.  **Body (Hanken Grotesk):** A clean, contemporary sans-serif with a high x-height, ensuring exercise instructions and habit descriptions are legible even at a glance during a workout.
3.  **Labels/Data (JetBrains Mono):** A technical monospaced font used for timestamps, set counts (e.g., 12 / 15 REPS), and secondary metadata.

**Mobile Optimization:** Headlines above 32px should scale down by 15% on small devices (under 375px width) to prevent awkward word breaks.

## Layout & Spacing

The layout follows a **4px baseline grid** to ensure mathematical harmony across all components.

- **Mobile First:** Content is primarily housed in a single-column fluid layout with a 20px side margin.
- **Card-Based Architecture:** Information is grouped into cards to allow for easy "glanceability."
- **Rhythm:** Use `lg` (24px) spacing between unrelated sections and `md` (16px) for elements within a group.
- **Safe Zones:** Ensure all touch targets for gym use (e.g., "Complete Set" button) have a minimum height of 56px and are separated by at least 12px of gutter space to prevent accidental taps during physical exertion.

## Elevation & Depth

To maintain a modern, sleek feel, this design system avoids heavy drop shadows. Depth is communicated through **Tonal Elevation**:

1.  **Level 0 (Background):** Pure #111316.
2.  **Level 1 (Default Card):** #1E2126. Used for secondary habits or inactive exercise cards.
3.  **Level 2 (Active/Primary Card):** #2C3036. This level receives a subtle 1px inner stroke of white at 10% opacity to define the edge against the background.
4.  **Accent Elevation:** Important status elements (like an active timer) use a soft glow (0px blur, 10px spread) of the primary color at 20% opacity to appear "energized" rather than just physically elevated.

## Shapes

The shape language is **"Athletic Rounded."** It avoids the "bubbly" look of many consumer apps, opting for a structured 0.5rem (8px) radius that feels engineered and professional.

- **Standard Elements:** 8px (rounded-md) for cards, input fields, and buttons.
- **Large Containers:** 16px (rounded-lg) for bottom sheets and top-level dashboard sections.
- **Progress Elements:** Progress bars should use the "Pill" (full round) shape to emphasize movement and flow.
- **Data Points:** Small tags and category chips use the "Pill" shape to distinguish them from interactive buttons.

## Components

### Progress Visualization
- **Rings:** Use for daily habit completion. The track is a 10% opacity version of the category color, with the stroke cap being "round."
- **Streak Bars:** Horizontal bars for weekly views. Use a gradient from the category color to a brighter tint of the same hue to indicate momentum.

### Exercise & Habit Cards
- **Exercise Demo Cards:** 16:9 aspect ratio image/video at the top, followed by `headline-md` title. Use a "Volt Green" accent line on the left border only if the exercise is currently in progress.
- **Habit Streak Cards:** Minimalist. Large `stat-value` number on the left, habit name in `body-lg` in the center, and a "check" action on the right.

### Interactive Elements
- **Primary Action Button:** Full-width, `#00f0ff` (primary-container) background, `#00363a` (on-primary) text (Bebas Neue). High-energy "press" state involves a 2px scale-down.
- **Chips:** Monospaced labels inside pill shapes. Used for tags like "Strength," "HIIT," or "Morning Routine."
- **Input Fields:** Dark background (#1E2126) with a 1px bottom border that turns "Electric Blue" on focus.

### Iconography
- Icons should be **Line-style with a 2px stroke width**, using rounded caps.
- Fitness icons (dumbbells, heart rates) use `primary-container` (#00f0ff).
- Habit icons (water, book, moon) use their respective category colors (`tertiary` variants).
