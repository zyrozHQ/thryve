---
name: Atelier Archive
colors:
  surface: '#fcf9f8'
  surface-dim: '#dcd9d9'
  surface-bright: '#fcf9f8'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f6f3f2'
  surface-container: '#f0eded'
  surface-container-high: '#eae7e7'
  surface-container-highest: '#e4e2e1'
  on-surface: '#1b1c1c'
  on-surface-variant: '#4d453e'
  inverse-surface: '#303030'
  inverse-on-surface: '#f3f0f0'
  outline: '#7f756d'
  outline-variant: '#d0c4ba'
  surface-tint: '#6c5c4a'
  primary: '#695948'
  on-primary: '#ffffff'
  primary-container: '#83725f'
  on-primary-container: '#fffbff'
  inverse-primary: '#d8c3ad'
  secondary: '#7d562d'
  on-secondary: '#ffffff'
  secondary-container: '#ffca98'
  on-secondary-container: '#7a532a'
  tertiary: '#73554b'
  on-tertiary: '#ffffff'
  tertiary-container: '#8e6d62'
  on-tertiary-container: '#fffbff'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#f5dfc8'
  primary-fixed-dim: '#d8c3ad'
  on-primary-fixed: '#25190c'
  on-primary-fixed-variant: '#534434'
  secondary-fixed: '#ffdcbd'
  secondary-fixed-dim: '#f0bd8b'
  on-secondary-fixed: '#2c1600'
  on-secondary-fixed-variant: '#623f18'
  tertiary-fixed: '#ffdbcf'
  tertiary-fixed-dim: '#e6beb1'
  on-tertiary-fixed: '#2c160e'
  on-tertiary-fixed-variant: '#5c4036'
  background: '#fcf9f8'
  on-background: '#1b1c1c'
  surface-variant: '#e4e2e1'
typography:
  display-lg:
    fontFamily: Playfair Display
    fontSize: 48px
    fontWeight: '700'
    lineHeight: 56px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Playfair Display
    fontSize: 32px
    fontWeight: '600'
    lineHeight: 40px
  headline-lg-mobile:
    fontFamily: Playfair Display
    fontSize: 28px
    fontWeight: '600'
    lineHeight: 36px
  headline-md:
    fontFamily: Playfair Display
    fontSize: 24px
    fontWeight: '500'
    lineHeight: 32px
  body-lg:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: '400'
    lineHeight: 28px
  body-md:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  label-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '600'
    lineHeight: 20px
    letterSpacing: 0.05em
  label-sm:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '500'
    lineHeight: 16px
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  base: 8px
  container-padding: 24px
  gutter: 16px
  stack-sm: 12px
  stack-md: 24px
  stack-lg: 48px
---

## Brand & Style
The design system is built for a luxury digital wardrobe and outfit planner, targeting an audience that values curation, slow fashion, and personal aesthetics. The personality is **Editorial Minimalism meets Warm Organization**—bridging the gap between the high-contrast drama of a fashion magazine and the serene order of a boutique closet.

The visual style utilizes a **Modern Minimalist** foundation with **Tactile** influences. It prioritizes generous negative space to let garment photography breathe, while using soft textures and subtle depth to evoke a sense of high-end physical materials like linen and silk. The goal is to make the user feel like a professional stylist within their own home.

## Colors
The palette is grounded in warm, organic neutrals to ensure that user-uploaded clothing photography (which varies in color) remains the focus.

- **Primary (Taupe):** Used for key brand moments, active states, and primary CTAs.
- **Secondary (Warm Sand):** Used for subtle highlights and secondary interactive elements.
- **Tertiary (Dusty Rose):** Reserved for delicate accents, notifications, or "Favorite" states.
- **Neutrals:** Charcoal Grey (#2C2C2C) provides high-legibility text without the harshness of pure black.
- **Surfaces:** Use #FAF9F6 (Oatmeal) for the base background and #F5F5F0 (Alabaster) for cards and nested containers to create soft, tiered depth.

## Typography
The typography system relies on a sophisticated "Serif-on-Sans" pairing. 

**Playfair Display** is used for all headlines and display text to evoke an editorial, high-fashion feeling. It should be used with slightly tighter letter-spacing for large titles. 

**Inter** is the functional workhorse, providing maximum clarity for navigation, metadata, and body copy. Use the `label-md` style for category headers and button labels, employing uppercase styling and tracking to enhance the premium feel.

## Layout & Spacing
This design system uses a **Fluid Grid** with fixed outer margins to ensure content feels contained and intentional.

- **Mobile:** 4-column grid, 24px side margins, 16px gutters.
- **Desktop/Tablet:** 12-column grid, centered with a max-width of 1280px.
- **Rhythm:** Use a strict 8px baseline. Vertical spacing between sections should be generous (`stack-lg`) to maintain the "Editorial" airy feel.
- **Grids:** Use a **Masonry Grid** for the "Closet" view to accommodate different garment aspect ratios, and a **Uniform Square Grid** for "Outfits" and "Collections."

## Elevation & Depth
The design system avoids heavy shadows in favor of **Tonal Layers** and **Ambient Depth**.

- **Surfaces:** Depth is primarily communicated through color shifts between Oatmeal (level 0) and Alabaster (level 1).
- **Shadows:** When necessary (e.g., floating action buttons or elevated cards), use a very diffused "Ambient Shadow": `0px 10px 30px rgba(44, 44, 44, 0.04)`.
- **Modals:** Use "Gliding Modals" that slide up from the bottom, covering 90% of the screen with a backdrop blur of 12px on the content beneath.

## Shapes
The shape language is soft and welcoming, moving away from the harshness of traditional minimalism.

- **Cards/Containers:** Use a standard radius of 20px (between `rounded-lg` and `rounded-xl`) to create a soft, organic frame for clothing.
- **Interactive Elements:** Buttons and Chips must be **Pill-shaped** (fully rounded) to contrast against the rectangular nature of clothing photography.
- **Icons:** Use thin (1px or 1.5px stroke) line-art icons with slightly rounded caps and joins to match the typography's refinement.

## Components
- **Buttons:** Primary buttons are pill-shaped, Charcoal Grey with White text. Secondary buttons use a Taupe outline with 1px thickness.
- **Cards:** Wardrobe item cards should have no border, utilizing an Alabaster background and 20px corner radius. Metadata (Brand, Size) should be in `label-sm`.
- **Persistent Bottom Bar:** A blurred Alabaster surface with thin line-art icons. The active state is indicated by a small Taupe dot beneath the icon rather than a fill change.
- **Chips:** Used for "Tags" (e.g., *Summer*, *Formal*). These are small, pill-shaped, and use the tertiary Dusty Rose color at 10% opacity for the background and full opacity for text.
- **Input Fields:** Bottom-aligned labels with a single 1px line in Charcoal (60% opacity), moving away from "box" inputs to maintain a clean look.
- **Outfit Canvas:** A dedicated workspace component using a subtle dot-grid background to assist in manual layout of garments.