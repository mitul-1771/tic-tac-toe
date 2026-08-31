---
name: Vibrant Edulore
colors:
  surface: '#fff9ed'
  surface-dim: '#dfd9ce'
  surface-bright: '#fff9ed'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f9f3e7'
  surface-container: '#f3ede1'
  surface-container-high: '#ede8dc'
  surface-container-highest: '#e7e2d6'
  on-surface: '#1d1c15'
  on-surface-variant: '#5a4045'
  inverse-surface: '#323029'
  inverse-on-surface: '#f6f0e4'
  outline: '#8e6f75'
  outline-variant: '#e2bdc4'
  surface-tint: '#bb0057'
  primary: '#b70054'
  on-primary: '#ffffff'
  primary-container: '#df1d6c'
  on-primary-container: '#fffbff'
  inverse-primary: '#ffb1c2'
  secondary: '#7e5700'
  on-secondary: '#ffffff'
  secondary-container: '#feb300'
  on-secondary-container: '#6a4800'
  tertiary: '#006673'
  on-tertiary: '#ffffff'
  tertiary-container: '#008091'
  on-tertiary-container: '#f8fdff'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#ffd9e0'
  primary-fixed-dim: '#ffb1c2'
  on-primary-fixed: '#3f0019'
  on-primary-fixed-variant: '#8f0041'
  secondary-fixed: '#ffdeac'
  secondary-fixed-dim: '#ffba38'
  on-secondary-fixed: '#281900'
  on-secondary-fixed-variant: '#604100'
  tertiary-fixed: '#a1efff'
  tertiary-fixed-dim: '#44d8f1'
  on-tertiary-fixed: '#001f25'
  on-tertiary-fixed-variant: '#004e59'
  background: '#fff9ed'
  on-background: '#1d1c15'
  surface-variant: '#e7e2d6'
typography:
  display-lg:
    fontFamily: Quicksand
    fontSize: 48px
    fontWeight: '700'
    lineHeight: 56px
  headline-lg:
    fontFamily: Quicksand
    fontSize: 36px
    fontWeight: '700'
    lineHeight: 44px
  headline-md:
    fontFamily: Quicksand
    fontSize: 28px
    fontWeight: '700'
    lineHeight: 36px
  body-lg:
    fontFamily: Quicksand
    fontSize: 24px
    fontWeight: '500'
    lineHeight: 32px
  body-md:
    fontFamily: Quicksand
    fontSize: 20px
    fontWeight: '500'
    lineHeight: 28px
  label-lg:
    fontFamily: Quicksand
    fontSize: 18px
    fontWeight: '700'
    lineHeight: 24px
    letterSpacing: 0.5px
  headline-lg-mobile:
    fontFamily: Quicksand
    fontSize: 28px
    fontWeight: '700'
    lineHeight: 34px
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  unit: 8px
  margin-edge: 40px
  gutter: 24px
  touch-target-min: 64px
  button-padding-x: 32px
  button-padding-y: 16px
---

## Brand & Style

This design system is built for children aged 6-10, focusing on clarity, energy, and educational engagement. The brand personality is cheerful, encouraging, and highly legible, ensuring that the interface never distracts from the learning objectives. 

The visual style is **Strictly Flat 2D**. It rejects all gradients, drop shadows, and 3D effects in favor of high-contrast solid blocks of color and thick, purposeful outlines. This "Digital Papercraft" approach ensures that interactive elements are immediately distinguishable from background illustrations. Every asset follows a vector-only aesthetic with consistent stroke weights to maintain a cohesive, hand-crafted feel that remains polished and professional.

## Colors

The color palette is inspired by the vibrant denominations of Indian currency, providing a culturally resonant yet universally "popping" color scheme. 

- **Primary (Magenta):** Used for critical actions and highlight moments.
- **Secondary (Orange):** Used for standard interactive buttons and progress indicators.
- **Backgrounds:** Keep backgrounds light (Stone or Lavender tints) to ensure that the primary colors and black outlines provide maximum contrast for accessibility.
- **Outlines:** All UI elements must use a consistent dark charcoal (#212121) outline to define boundaries against the solid color fills.

## Typography

We use **Quicksand** across the entire system for its friendly, rounded terminals and high legibility. 

- **Scale:** Type is oversized by default to accommodate younger readers and touch-based interaction.
- **Weight:** Use Bold (700) for all headings and interactive labels to ensure they stand out against vibrant backgrounds.
- **Readability:** Maintain generous line heights (at least 1.4x) to help children track text across the screen. 
- **Contrast:** Text should strictly be either White (#FFFFFF) on dark colored backgrounds or Dark Charcoal (#212121) on light backgrounds. Avoid using mid-tone colors for text.

## Layout & Spacing

The system is optimized for a **16:9 Landscape orientation**, reflecting standard tablet and desktop gaming environments. 

- **Grid Model:** A 12-column fluid grid is used for overlay menus, while the core gameplay utilizes a "Safe Zone" layout. 
- **Safe Zones:** Keep all critical interactive elements at least 40px away from the screen edges to prevent accidental "home" swipes or bezel interference.
- **Touch Targets:** For this age group, targets must be large. No interactive element should be smaller than 64x64px.
- **Spacing Rhythm:** Use a base 8px increment. Components should have generous internal padding to create "clickable" volume.

## Elevation & Depth

In keeping with the **Strictly Flat 2D** mandate, depth is conveyed through **Bold Borders** and **Color Layering** rather than shadows or blurs.

- **Stacking:** Use high-contrast outlines (4px to 6px) to separate elements. A thicker border indicates the most foreground element (e.g., a modal or a popup).
- **Z-Axis Simulation:** Use "Offset Fills" to simulate a button being pressed. Instead of a shadow, move the foreground fill 4px down and right while keeping the outline or a "shadow block" (a darker solid color) in place.
- **Tonal Tiers:** Backgrounds use the lightest tints (Stone/Lavender), mid-ground elements use Secondary colors (Orange/Cyan), and foreground/interactive elements use Primary colors (Magenta).

## Shapes

The shape language is **Organic and Friendly**. 

- **Base Corner Radius:** A standard 16px (1rem) radius is applied to cards and containers.
- **Buttons:** Use higher roundedness (up to 32px or Pill-shaped) to make them feel inviting and "soft" despite the flat aesthetic.
- **Stroke:** Every shape must have a solid, uniform stroke of 4px or 6px. Inner elements (like icons) use a 3px stroke. Strokes should never be tapered; they remain constant-width.

## Components

- **Buttons:** Large, pill-shaped or highly rounded rectangles. They feature a thick 4px dark outline and a solid color fill. Upon "Active" state, the button shifts downward by 4px to simulate a physical click.
- **Information Chips:** Used for currency or score. These use the Secondary colors (Orange or Green) with a leading icon.
- **Dialog Bubbles:** For character speech, use a solid white or light-cyan background with a thick border and a sharp "pointer" tail.
- **Cards:** Used for inventory or level selection. Rectangular with 16px corner radius, featuring a distinct header area in a solid primary color.
- **Input Fields:** Oversized text boxes with a thick border and a subtle 5% Stone tint to indicate the typing area.
- **Progress Bars:** Solid "track" color (Stone) with a vibrant "fill" color (Cyan or Green). The fill ends in a rounded cap to maintain the friendly aesthetic.