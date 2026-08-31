---
name: Gebby's World
colors:
  surface: '#f8f9f9'
  surface-dim: '#d9dada'
  surface-bright: '#f8f9f9'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f3f4f4'
  surface-container: '#edeeee'
  surface-container-high: '#e7e8e8'
  surface-container-highest: '#e1e3e3'
  on-surface: '#191c1c'
  on-surface-variant: '#564337'
  inverse-surface: '#2e3131'
  inverse-on-surface: '#f0f1f1'
  outline: '#897365'
  outline-variant: '#dcc1b1'
  surface-tint: '#944a00'
  primary: '#944a00'
  on-primary: '#ffffff'
  primary-container: '#e67e22'
  on-primary-container: '#502600'
  inverse-primary: '#ffb783'
  secondary: '#006497'
  on-secondary: '#ffffff'
  secondary-container: '#77c2ff'
  on-secondary-container: '#004f79'
  tertiary: '#b02d21'
  on-tertiary: '#ffffff'
  tertiary-container: '#ff6855'
  on-tertiary-container: '#6a0001'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#ffdcc5'
  primary-fixed-dim: '#ffb783'
  on-primary-fixed: '#301400'
  on-primary-fixed-variant: '#713700'
  secondary-fixed: '#cce5ff'
  secondary-fixed-dim: '#92ccff'
  on-secondary-fixed: '#001e31'
  on-secondary-fixed-variant: '#004b73'
  tertiary-fixed: '#ffdad5'
  tertiary-fixed-dim: '#ffb4a9'
  on-tertiary-fixed: '#410000'
  on-tertiary-fixed-variant: '#8e130c'
  background: '#f8f9f9'
  on-background: '#191c1c'
  surface-variant: '#e1e3e3'
typography:
  headline-xl:
    fontFamily: Quicksand
    fontSize: 48px
    fontWeight: '700'
    lineHeight: 56px
    letterSpacing: -1px
  headline-lg:
    fontFamily: Quicksand
    fontSize: 32px
    fontWeight: '700'
    lineHeight: 40px
  headline-lg-mobile:
    fontFamily: Quicksand
    fontSize: 28px
    fontWeight: '700'
    lineHeight: 34px
  body-lg:
    fontFamily: Quicksand
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
  label-bold:
    fontFamily: Quicksand
    fontSize: 18px
    fontWeight: '800'
    lineHeight: 24px
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  unit: 8px
  touch-target-min: 64px
  gutter: 24px
  margin-mobile: 16px
  margin-desktop: 40px
---

## Brand & Style

The design system is built for a playful, educational environment centered around Gebby the bear. The brand personality is energetic, encouraging, and highly accessible. It targets children aged 3–7, requiring a UI that is immediately intuitive without the need for complex reading.

The visual style is **100% Flat 2D Vector**. It intentionally rejects modern trends of depth like glassmorphism or neomorphism in favor of a "Sticker-Book" aesthetic. 

- **Flatness:** Absolutely no gradients, glows, or inner shadows.
- **Line Work:** Elements are defined by consistent, thick strokes (matching Gebby's outlines) to ensure objects are distinct from backgrounds.
- **Clarity:** High-contrast color blocks ensure that interactive zones are unmistakable for developing motor skills.

## Colors

The palette is derived directly from the Gebby character assets. It utilizes a "Safety-First" contrast ratio to ensure readability for young eyes.

- **Primary (Gebby Orange):** Used for main actions, rewards, and joyful highlights.
- **Secondary (Hero Blue):** Used for navigation, secondary buttons, and information panels.
- **Tertiary (Belt Red):** Reserved for urgent feedback, "Stop" actions, or high-energy game mechanics.
- **Neutral (Polo White):** Used for surface areas, card backgrounds, and text contrast.
- **Stroke (Deep Navy):** A very dark blue-gray used for all outlines and body text, providing a softer but equally legible alternative to pure black.

## Typography

This design system uses **Quicksand** across all typography roles, including headlines, body text, and labels. This ensures a consistent, soft, and approachable feel that matches our character illustrations and aids in letter recognition through geometric clarity.

- **Scale:** Typography is intentionally oversized. 
- **Weight:** Use Bold (700) for headlines and ExtraBold (800) for interactive labels to maximize legibility. 
- **Casing:** Use Sentence case for instructions and Uppercase for short, tactile button labels (e.g., "GO", "NEXT", "DONE").
- **Contrast:** Text must always sit on a high-contrast background block; avoid placing text directly over complex illustrations.

## Layout & Spacing

The layout follows a **Fluid Grid** model but prioritizes "Safe Touch Zones." 

- **Touch Targets:** No interactive element should be smaller than 64px. For children, larger targets reduce frustration.
- **Rhythm:** An 8px base unit governs all padding and margins.
- **Reflow:** On mobile/tablet (primary devices), layouts should be single-column or simple 2-column grids to prevent visual clutter. 
- **Negative Space:** Use generous margins (minimum 24px) around text blocks to ensure Gebby’s illustrations have room to "breathe" without distracting from the educational content.

## Elevation & Depth

To maintain the 100% flat aesthetic, depth is communicated through **Bold Borders** and **Color Blocking** rather than light and shadow.

- **The "Sticker" Look:** Active elements use a thick (4px-6px) solid stroke in the `stroke_color_hex`.
- **Layering:** Hierarchy is established by "stacking" solid color shapes. For example, a blue card sits on a white background, defined only by its heavy border.
- **No Shadows:** Shadows are strictly prohibited. To show "press" states, the element should physically shift (translate Y) or change its border thickness, mimicking a mechanical button being pushed.

## Shapes

The shape language is **Rounded** to mirror the soft, approachable features of Gebby the bear.

- **Corners:** Use a consistent `0.5rem` (8px) base radius, scaling up to `1rem` (16px) for standard containers and buttons. 
- **Pills:** Use pill-shaped containers for "Status" indicators or small chips.
- **Consistency:** If a border is applied to a rounded container, the stroke must follow the corner radius perfectly to maintain the high-quality vector feel.

## Components

### Buttons
- **Primary:** Orange background, Navy stroke (4px), White Uppercase Text.
- **Secondary:** Blue background, Navy stroke (4px), White Uppercase Text.
- **State:** On "Tap," the button should shift down 4px and the stroke should remain anchored, creating a "pressed" effect without using 3D rendering.

### Cards
- White background with a Navy stroke. 
- Content inside is centered. 
- Headers inside cards use the Primary Orange for the background of the title area to create a "tab" look.

### Input Fields / Selection
- Large, chunky boxes.
- Selected state uses a Tertiary Red stroke or a fill of Primary Orange to make the choice unmistakable.

### Feedback Toasts
- Use "Hero Blue" for tips and "Tertiary Red" for "Try Again" messages.
- Always accompany text with a simplified Gebby icon to provide visual context for non-readers.

### Navigation
- Large circular "Home" or "Back" buttons in the corners, consistently placed across all screens to build muscle memory.