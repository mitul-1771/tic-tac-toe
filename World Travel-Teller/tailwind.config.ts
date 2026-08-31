import type { Config } from 'tailwindcss';

/**
 * Tokens transcribed from gebby_s_world/DESIGN.md.
 *
 * Sizing: DESIGN.md gives px against a 16:9 canvas. Nothing here is a raw px
 * value, because the game must scale from a landscape phone to a desktop.
 * Everything is in `u` — one unit is 1% of the game frame's height, set from
 * viewport units in globals.css. At the 720px design height u = 7.2px, so
 * headline-xl's 48px becomes 6.667u.
 *
 * Type and touch targets carry a px floor via max(). Pure proportional scaling
 * would put 18px label text at 7px on a 375px-tall phone, and would shrink the
 * currency buttons below the 64px minimum DESIGN.md sets.
 *
 * Note on fonts: DESIGN.md specifies Quicksand for every role, and the start
 * screen mockup sets `font-family: Quicksand` inline. The generated Tailwind
 * config in the mockups says Plus Jakarta Sans. Going with DESIGN.md.
 */
const u = (n: number) => `calc(var(--u) * ${n})`;
const uMin = (px: number, n: number) => `max(${px}px, calc(var(--u) * ${n}))`;

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        surface: '#f8f9f9',
        'surface-dim': '#d9dada',
        'surface-bright': '#f8f9f9',
        'surface-container-lowest': '#ffffff',
        'surface-container-low': '#f3f4f4',
        'surface-container': '#edeeee',
        'surface-container-high': '#e7e8e8',
        'surface-container-highest': '#e1e3e3',
        'surface-variant': '#e1e3e3',
        'on-surface': '#191c1c',
        'on-surface-variant': '#564337',
        'inverse-surface': '#2e3131',
        'inverse-on-surface': '#f0f1f1',
        outline: '#897365',
        'outline-variant': '#dcc1b1',
        'surface-tint': '#944a00',
        primary: '#944a00',
        'on-primary': '#ffffff',
        'primary-container': '#e67e22',
        'on-primary-container': '#502600',
        'inverse-primary': '#ffb783',
        'primary-fixed': '#ffdcc5',
        'primary-fixed-dim': '#ffb783',
        'on-primary-fixed': '#301400',
        'on-primary-fixed-variant': '#713700',
        secondary: '#006497',
        'on-secondary': '#ffffff',
        'secondary-container': '#77c2ff',
        'on-secondary-container': '#004f79',
        'secondary-fixed': '#cce5ff',
        'secondary-fixed-dim': '#92ccff',
        'on-secondary-fixed': '#001e31',
        'on-secondary-fixed-variant': '#004b73',
        tertiary: '#b02d21',
        'on-tertiary': '#ffffff',
        'tertiary-container': '#ff6855',
        'on-tertiary-container': '#6a0001',
        'tertiary-fixed': '#ffdad5',
        'tertiary-fixed-dim': '#ffb4a9',
        'on-tertiary-fixed': '#410000',
        'on-tertiary-fixed-variant': '#8e130c',
        error: '#ba1a1a',
        'on-error': '#ffffff',
        'error-container': '#ffdad6',
        'on-error-container': '#93000a',
        background: '#f8f9f9',
        'on-background': '#191c1c',
        /**
         * The single stroke colour every outline uses. DESIGN.md calls it "Deep
         * Navy"; the mockups apply it as `on-secondary-fixed`. Aliased so the
         * intent reads clearly at the call site.
         */
        ink: '#001e31',
        /** The green START button, and the game-over CTA. Not in the token set. */
        go: '#4ade80',
        'go-dark': '#166534',
      },
      fontFamily: {
        sans: ['var(--font-quicksand)', 'Quicksand', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        'headline-xl': [uMin(24, 6.667), { lineHeight: '1.16', letterSpacing: '-0.02em', fontWeight: '700' }],
        'headline-lg': [uMin(18, 4.444), { lineHeight: '1.25', fontWeight: '700' }],
        'body-lg': [uMin(13, 2.778), { lineHeight: '1.4', fontWeight: '600' }],
        'label-bold': [uMin(11, 2.5), { lineHeight: '1.33', letterSpacing: '0.02em', fontWeight: '800' }],
        /** The oversized currency glyphs and the score numerals. */
        'glyph-xl': [uMin(30, 9), { lineHeight: '1', fontWeight: '700' }],
        'numeral-xl': [uMin(34, 10), { lineHeight: '1', fontWeight: '800' }],
      },
      spacing: {
        u1: u(1),
        u2: u(2),
        u3: u(3),
        u4: u(4),
        u5: u(5),
        u6: u(6),
        u8: u(8),
        u10: u(10),
        u12: u(12),
        u16: u(16),
        /** DESIGN.md: no interactive element below 64px. */
        touch: uMin(64, 9),
        gutter: uMin(12, 3),
        'margin-edge': uMin(14, 5),
      },
      borderRadius: {
        DEFAULT: '0.5rem',
        md: '0.75rem',
        lg: '1rem',
        xl: '1.5rem',
        pill: '9999px',
      },
      borderWidth: {
        3: '3px',
        6: '6px',
        8: '8px',
      },
      keyframes: {
        /* The traveller leaves to the left, the next one arrives from the right. */
        'traveller-out': {
          '0%': { opacity: '1', transform: 'translateX(0) scale(1)' },
          '100%': { opacity: '0', transform: 'translateX(-160%) scale(0.9)' },
        },
        'traveller-in': {
          '0%': { opacity: '0', transform: 'translateX(150%) scale(0.9)' },
          '70%': { opacity: '1', transform: 'translateX(-4%) scale(1.02)' },
          '100%': { opacity: '1', transform: 'translateX(0) scale(1)' },
        },
        /* Wrong answer: fast horizontal shake, plus a brief red wash. */
        'shake-x': {
          '0%, 100%': { transform: 'translateX(0)' },
          '10%': { transform: 'translateX(-6%)' },
          '25%': { transform: 'translateX(6%)' },
          '40%': { transform: 'translateX(-4%)' },
          '55%': { transform: 'translateX(4%)' },
          '70%': { transform: 'translateX(-2%)' },
          '85%': { transform: 'translateX(2%)' },
        },
        'red-flash': {
          '0%': { opacity: '0' },
          '18%': { opacity: '0.55' },
          '100%': { opacity: '0' },
        },
        'pop-in': {
          '0%': { opacity: '0', transform: 'scale(0.8)' },
          '65%': { opacity: '1', transform: 'scale(1.05)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        'bounce-in': {
          '0%': { opacity: '0', transform: 'scale(0.85) translateY(6%)' },
          '60%': { opacity: '1', transform: 'scale(1.03) translateY(0)' },
          '100%': { opacity: '1', transform: 'scale(1) translateY(0)' },
        },
        'score-pop': {
          '0%, 100%': { transform: 'scale(1)' },
          '45%': { transform: 'scale(1.22)' },
        },
        'rise-fade': {
          '0%': { opacity: '0', transform: 'translate(-50%, 0) scale(0.7)' },
          '22%': { opacity: '1', transform: 'translate(-50%, -18%) scale(1.15)' },
          '100%': { opacity: '0', transform: 'translate(-50%, -220%) scale(1)' },
        },
        'urgent-pulse': {
          '0%, 100%': { transform: 'scale(1)' },
          '50%': { transform: 'scale(1.07)' },
        },
        'gebby-bob': {
          '0%, 100%': { transform: 'translateY(0) rotate(-2deg)' },
          '50%': { transform: 'translateY(-3%) rotate(2deg)' },
        },

        /* ── Correct-answer celebration ──────────────────── */
        /* The old feedback was a small drifting "+1". These make it unmissable. */
        'reward-pop': {
          '0%': { opacity: '0', transform: 'translate(-50%, -50%) scale(0.3) rotate(-8deg)' },
          '45%': { opacity: '1', transform: 'translate(-50%, -50%) scale(1.18) rotate(3deg)' },
          '65%': { opacity: '1', transform: 'translate(-50%, -50%) scale(1) rotate(0deg)' },
          '100%': { opacity: '0', transform: 'translate(-50%, -122%) scale(1.05) rotate(0deg)' },
        },
        'green-wash': {
          '0%': { opacity: '0' },
          '22%': { opacity: '0.42' },
          '100%': { opacity: '0' },
        },
        'ring-burst': {
          '0%': { opacity: '0.9', transform: 'translate(-50%, -50%) scale(0.2)' },
          '100%': { opacity: '0', transform: 'translate(-50%, -50%) scale(2.6)' },
        },
        'key-correct': {
          '0%, 100%': { transform: 'translateY(0) scale(1)' },
          '35%': { transform: 'translateY(-6%) scale(1.08)' },
        },
        'key-wrong': {
          '0%': { opacity: '0' },
          '25%': { opacity: '0.6' },
          '100%': { opacity: '0' },
        },
        /* Flat confetti — squares, no blur, per the 100%-flat mandate. */
        'confetti-fall': {
          '0%': { opacity: '1', transform: 'translateY(0) rotate(0deg)' },
          // Distance in `u` (1% of frame height), not cqh — container query units
          // would need a container-type ancestor, which nothing here declares.
          '100%': { opacity: '0', transform: 'translateY(calc(var(--u) * 62)) rotate(540deg)' },
        },
      },
      animation: {
        'traveller-out': 'traveller-out 320ms cubic-bezier(0.5, 0, 0.75, 0) forwards',
        'traveller-in': 'traveller-in 420ms cubic-bezier(0.34, 1.4, 0.64, 1)',
        'shake-x': 'shake-x 340ms cubic-bezier(0.36, 0.07, 0.19, 0.97)',
        'red-flash': 'red-flash 420ms ease-out forwards',
        'pop-in': 'pop-in 240ms cubic-bezier(0.34, 1.56, 0.64, 1)',
        'bounce-in': 'bounce-in 360ms cubic-bezier(0.34, 1.56, 0.64, 1)',
        'score-pop': 'score-pop 320ms cubic-bezier(0.34, 1.56, 0.64, 1)',
        'rise-fade': 'rise-fade 1s cubic-bezier(0.2, 0.7, 0.3, 1) forwards',
        'urgent-pulse': 'urgent-pulse 620ms ease-in-out infinite',
        'gebby-bob': 'gebby-bob 3.2s ease-in-out infinite',
        'reward-pop': 'reward-pop 1.15s cubic-bezier(0.2, 0.7, 0.3, 1) forwards',
        'green-wash': 'green-wash 620ms ease-out forwards',
        'ring-burst': 'ring-burst 620ms cubic-bezier(0.2, 0.7, 0.3, 1) forwards',
        'key-correct': 'key-correct 420ms cubic-bezier(0.34, 1.56, 0.64, 1)',
        'key-wrong': 'key-wrong 420ms ease-out forwards',
        'confetti-fall': 'confetti-fall 1.1s cubic-bezier(0.3, 0.6, 0.5, 1) forwards',
      },
    },
  },
  plugins: [],
};

export default config;
