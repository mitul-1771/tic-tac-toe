---
name: Carnival Rush
colors:
  surface: '#f9f9f9'
  surface-dim: '#dadada'
  surface-bright: '#f9f9f9'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f3f3f4'
  surface-container: '#eeeeee'
  surface-container-high: '#e8e8e8'
  surface-container-highest: '#e2e2e2'
  on-surface: '#1a1c1c'
  on-surface-variant: '#5c3f3c'
  inverse-surface: '#2f3131'
  inverse-on-surface: '#f0f1f1'
  outline: '#916f6b'
  outline-variant: '#e6bdb9'
  surface-tint: '#bf0317'
  primary: '#a80012'
  on-primary: '#ffffff'
  primary-container: '#d11a21'
  on-primary-container: '#ffe6e3'
  inverse-primary: '#ffb4ac'
  secondary: '#745c00'
  on-secondary: '#ffffff'
  secondary-container: '#fdcc15'
  on-secondary-container: '#6e5700'
  tertiary: '#00558f'
  on-tertiary: '#ffffff'
  tertiary-container: '#006eb6'
  on-tertiary-container: '#e1edff'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#ffdad6'
  primary-fixed-dim: '#ffb4ac'
  on-primary-fixed: '#410003'
  on-primary-fixed-variant: '#93000e'
  secondary-fixed: '#ffe089'
  secondary-fixed-dim: '#f0c100'
  on-secondary-fixed: '#241a00'
  on-secondary-fixed-variant: '#574500'
  tertiary-fixed: '#d1e4ff'
  tertiary-fixed-dim: '#9dcaff'
  on-tertiary-fixed: '#001d35'
  on-tertiary-fixed-variant: '#00497c'
  background: '#f9f9f9'
  on-background: '#1a1c1c'
  surface-variant: '#e2e2e2'
  carnival-red: '#d11a21'
  carnival-red-dark: '#b3151c'
  golden-yellow: '#f4c400'
  candy-pink: '#e84e89'
  sky-blue: '#5ce1e6'
  ocean-blue: '#00579b'
  deep-navy: '#001944'
typography:
  display-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 40px
    fontWeight: '800'
    lineHeight: 48px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 32px
    fontWeight: '700'
    lineHeight: 40px
  headline-lg-mobile:
    fontFamily: Plus Jakarta Sans
    fontSize: 28px
    fontWeight: '700'
    lineHeight: 36px
  headline-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 24px
    fontWeight: '700'
    lineHeight: 32px
  headline-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 20px
    fontWeight: '700'
    lineHeight: 28px
  body-lg:
    fontFamily: Be Vietnam Pro
    fontSize: 18px
    fontWeight: '500'
    lineHeight: 28px
  body-md:
    fontFamily: Be Vietnam Pro
    fontSize: 16px
    fontWeight: '500'
    lineHeight: 24px
  label-lg:
    fontFamily: Be Vietnam Pro
    fontSize: 14px
    fontWeight: '700'
    lineHeight: 20px
    letterSpacing: 0.02em
rounded:
  sm: 0.5rem
  DEFAULT: 1rem
  md: 1.5rem
  lg: 2rem
  xl: 3rem
  full: 9999px
spacing:
  xs: 4px
  base: 8px
  sm: 12px
  gutter: 16px
  md: 24px
  lg: 32px
  xl: 48px
  margin-mobile: 20px
  margin-desktop: 64px
---

## Brand & Style
The brand personality is exuberant, high-energy, and unapologetically playful. It draws inspiration from classic carnival midways and arcade aesthetics, targeting an audience looking for instant engagement and nostalgic fun. 

The design style is **Tactile / Skeuomorphic** with a heavy influence of **High-Contrast Bold**. It utilizes physical metaphors like thick "wooden" shelves, "squishy" inflated balloons, and stamped metal coins. Every element should feel interactive and "clickable," characterized by exaggerated depth, vibrant saturations, and dynamic animations that evoke the sensory overload of a fairground.

## Colors
The palette is built on high-chroma primary colors. 
- **Primary (Carnival Red):** Used for main structural elements and urgent UI feedback.
- **Secondary (Golden Yellow):** Used for framing, highlights, and high-value currency items.
- **Tertiary (Ocean Blue):** Provides a grounding contrast for interactive zones like the conveyor base.
- **Accents:** Candy Pink and Sky Blue are used for secondary items (balloons, fairy lights) to maintain a festive, multi-colored environment.

Use contrasting borders (e.g., Yellow on Red, or Cyan on Blue) to create the "marquee" effect seen in the headers and buttons.

## Typography
The typography strategy prioritizes readability amidst visual chaos. 
- **Display and Headlines:** Use *Plus Jakarta Sans* with heavy weights (700-800). For "Currency" or "Score" values, use the font-black weight to simulate stamped or printed arcade digits.
- **Body and Labels:** *Be Vietnam Pro* provides a friendly, contemporary feel that remains legible at smaller sizes. 
- **Special Styling:** Text inside interactive elements often utilizes a drop-shadow or high-contrast color (e.g., Yellow text on Red background) to ensure it pops against complex patterns.

## Layout & Spacing
The layout follows a **Fluid "Stage" Model**. Rather than a traditional grid, the UI is treated as a theatrical set:
- **Header:** Fixed at 96px (24 units) to house stats and global controls.
- **Main Stage:** A centered booth container that scales to fill available space while maintaining safe margins (64px on desktop).
- **Foreground Layer:** Characters and dialogue bubbles are anchored to the corners, overlapping the main stage to create a sense of depth (z-index layering).
- **Spacing Rhythm:** Based on an 8px base unit. Component internal padding uses 'sm' (12px) for tight elements and 'lg' (32px) for spacious speech bubbles.

## Elevation & Depth
Depth is not communicated through subtle shadows, but through **Exaggerated Physicality**:
- **3D Offset Shadows:** Use solid-color bottom borders (e.g., `8px` or `12px` thick) instead of blurs to simulate thick physical objects.
- **Inner Gloss:** Use inset white box-shadows (e.g., `inset 0 4px 8px rgba(255,255,255,0.4)`) to create a "plastic" or "lacquered" sheen on buttons.
- **Stacking:** Elements should use a clear Z-axis hierarchy: 
  1. Background patterns (Sunbursts/Gradients)
  2. Stationary structures (Booth/Shelf)
  3. Dynamic items (Conveyor items)
  4. Foreground characters and UI overlays.
- **Tactile Feedback:** Hover states should involve a scale-up (105-110%) and a slight upward translation (-4px) to simulate the object being "picked up."

## Shapes
The shape language is dominated by **Pills and Super-ellipses**. 
- **Containers:** Large containers (booths, speech bubbles) use a `2rem` (32px) radius.
- **Buttons/Chips:** Interactive pills use `full` rounding (9999px).
- **Currency/Notes:** Rectangular items should have a "soft" feel with `1rem` (16px) corners to avoid sharp edges that clash with the friendly aesthetic.
- **Borders:** All primary containers must have a thick border (min 4px) to define the "Carnival Booth" structure.

## Components
- **Game Buttons (Pills):** Thick-bordered capsules with a solid "offset" shadow below and a white gloss highlight above.
- **Conveyor Cards (Currency):** Rectangular notes with thick borders and rotating animations. They should use `transition-all` for smooth scaling on hover.
- **Speech Bubbles:** Rounded containers with a bottom-oriented triangle "tail." Must include a thick border and an offset drop shadow.
- **Fairy Lights:** Small circular nodes with `animate-pulse` and a `drop-shadow` glow matching their background color.
- **Score Counters:** Blue-themed pills with internal vertical rhythm, separating the label from the dynamic value.
- **Marquee Borders:** The "Diamond Border" uses repeating patterns or thick colored lines (Red/Yellow) to frame the primary action area.