import type { Config } from 'tailwindcss';

/**
 * Tokens transcribed from vibrant_edulore/DESIGN.md.
 *
 * Sizing note: DESIGN.md specifies px against a 1280×720 canvas. Nothing here is
 * a raw px value, because the game must scale proportionally from a landscape
 * phone to a desktop. Everything is expressed in `u` — one unit is 1% of the
 * game frame's height, set from viewport units in globals.css. At the 720px
 * design height u = 7.2px, so display-lg's 48px becomes 6.667u.
 *
 * Type and touch targets carry a px floor via max(). Pure proportional scaling
 * would put 18px label text at 7px on a 375px-tall phone, and would shrink the
 * currency buttons well below the 64px minimum the brief requires.
 */
const u = (n: number) => `calc(var(--u) * ${n})`;
/** Proportional, but never below a legible/tappable px floor. */
const uMin = (px: number, n: number) => `max(${px}px, calc(var(--u) * ${n}))`;

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        outline: '#8e6f75',
        error: '#ba1a1a',
        'on-error': '#ffffff',
        'error-container': '#ffdad6',
        'on-error-container': '#93000a',
        background: '#fff9ed',
        'on-background': '#1d1c15',
        surface: '#fff9ed',
        'surface-dim': '#dfd9ce',
        'surface-bright': '#fff9ed',
        'surface-container-lowest': '#ffffff',
        'surface-container-low': '#f9f3e7',
        'surface-container': '#f3ede1',
        'surface-container-high': '#ede8dc',
        'surface-container-highest': '#e7e2d6',
        'surface-variant': '#e7e2d6',
        'on-surface': '#1d1c15',
        'on-surface-variant': '#5a4045',
        'inverse-surface': '#323029',
        'inverse-on-surface': '#f6f0e4',
        'outline-variant': '#e2bdc4',
        'surface-tint': '#bb0057',
        primary: '#b70054',
        'on-primary': '#ffffff',
        'primary-container': '#df1d6c',
        'on-primary-container': '#fffbff',
        'inverse-primary': '#ffb1c2',
        'primary-fixed': '#ffd9e0',
        'primary-fixed-dim': '#ffb1c2',
        'on-primary-fixed': '#3f0019',
        'on-primary-fixed-variant': '#8f0041',
        secondary: '#7e5700',
        'on-secondary': '#ffffff',
        'secondary-container': '#feb300',
        'on-secondary-container': '#6a4800',
        'secondary-fixed': '#ffdeac',
        'secondary-fixed-dim': '#ffba38',
        'on-secondary-fixed': '#281900',
        'on-secondary-fixed-variant': '#604100',
        tertiary: '#006673',
        'on-tertiary': '#ffffff',
        'tertiary-container': '#008091',
        'on-tertiary-container': '#f8fdff',
        'tertiary-fixed': '#a1efff',
        'tertiary-fixed-dim': '#44d8f1',
        'on-tertiary-fixed': '#001f25',
        'on-tertiary-fixed-variant': '#004e59',
        // DESIGN.md mandates a single charcoal outline on every element.
        ink: '#212121',
      },
      fontFamily: {
        sans: ['var(--font-quicksand)', 'Quicksand', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        'display-lg': [uMin(22, 6.667), { lineHeight: '1.16', fontWeight: '700' }],
        'headline-lg': [uMin(18, 5), { lineHeight: '1.22', fontWeight: '700' }],
        'headline-md': [uMin(15, 3.889), { lineHeight: '1.28', fontWeight: '700' }],
        'body-lg': [uMin(13, 3.333), { lineHeight: '1.4', fontWeight: '500' }],
        'body-md': [uMin(12, 2.778), { lineHeight: '1.4', fontWeight: '500' }],
        'label-lg': [uMin(11, 2.5), { lineHeight: '1.35', letterSpacing: '0.5px', fontWeight: '700' }],
        // Oversized numerals for the change target and score readouts.
        'numeral-xl': [uMin(28, 9), { lineHeight: '1', fontWeight: '700' }],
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
        u20: u(20),
        // The brief's hard floor: no interactive element below 64×64px.
        touch: uMin(64, 9),
        'margin-edge': uMin(16, 5.5),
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
      },
      keyframes: {
        // Correct: the floating score, and a quick swell on the customer.
        'rise-fade': {
          '0%': { opacity: '0', transform: 'translate(-50%, 0) scale(0.6)' },
          '20%': { opacity: '1', transform: 'translate(-50%, -10%) scale(1.15)' },
          '100%': { opacity: '0', transform: 'translate(-50%, -260%) scale(1)' },
        },
        'customer-cheer': {
          '0%, 100%': { transform: 'scale(1) translateY(0)' },
          '35%': { transform: 'scale(1.12) translateY(-3%)' },
          '65%': { transform: 'scale(1.05) translateY(-1%)' },
        },
        // Mistake: a sharp horizontal shake on the tray, and a stamped red X.
        'shake-x': {
          '0%, 100%': { transform: 'translateX(0)' },
          '12%': { transform: 'translateX(-5%)' },
          '28%': { transform: 'translateX(5%)' },
          '44%': { transform: 'translateX(-3.5%)' },
          '60%': { transform: 'translateX(3.5%)' },
          '78%': { transform: 'translateX(-1.5%)' },
        },
        'cross-pop': {
          '0%': { opacity: '0', transform: 'translate(-50%, -50%) scale(0.3) rotate(-18deg)' },
          '35%': { opacity: '1', transform: 'translate(-50%, -50%) scale(1.25) rotate(6deg)' },
          '60%': { opacity: '1', transform: 'translate(-50%, -50%) scale(1) rotate(0deg)' },
          '100%': { opacity: '0', transform: 'translate(-50%, -50%) scale(1.1) rotate(0deg)' },
        },
        'bounce-in': {
          '0%': { opacity: '0', transform: 'scale(0.8) translateY(6%)' },
          '55%': { opacity: '1', transform: 'scale(1.04) translateY(0)' },
          '100%': { opacity: '1', transform: 'scale(1) translateY(0)' },
        },
        // A customer walking up to the counter, and the served one leaving.
        'customer-in': {
          '0%': { opacity: '0', transform: 'translateX(38%) scale(0.86)' },
          '100%': { opacity: '1', transform: 'translateX(0) scale(1)' },
        },
        'pop-in': {
          '0%': { transform: 'scale(0.4)', opacity: '0' },
          '70%': { transform: 'scale(1.12)', opacity: '1' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
        // Timer urgency: the bar pulses once it is nearly out.
        'urgent-pulse': {
          '0%, 100%': { transform: 'scale(1)', filter: 'brightness(1)' },
          '50%': { transform: 'scale(1.06)', filter: 'brightness(1.25)' },
        },
        'tag-wobble': {
          '0%, 100%': { transform: 'rotate(9deg)' },
          '50%': { transform: 'rotate(13deg)' },
        },
        // First-run hint: a note leans toward the tray, showing where money goes.
        'hint-nudge': {
          '0%, 100%': { transform: 'translate(0, 0) rotate(0deg)' },
          '45%': { transform: 'translate(34%, -14%) rotate(7deg)' },
          '70%': { transform: 'translate(10%, -4%) rotate(2deg)' },
        },
      },
      animation: {
        'rise-fade': 'rise-fade 1.1s cubic-bezier(0.2, 0.7, 0.3, 1) forwards',
        'customer-cheer': 'customer-cheer 620ms cubic-bezier(0.34, 1.56, 0.64, 1)',
        'shake-x': 'shake-x 420ms cubic-bezier(0.36, 0.07, 0.19, 0.97)',
        'cross-pop': 'cross-pop 800ms ease-out forwards',
        'bounce-in': 'bounce-in 340ms cubic-bezier(0.34, 1.56, 0.64, 1)',
        'customer-in': 'customer-in 420ms cubic-bezier(0.34, 1.4, 0.64, 1)',
        'pop-in': 'pop-in 220ms cubic-bezier(0.34, 1.56, 0.64, 1)',
        'urgent-pulse': 'urgent-pulse 620ms ease-in-out infinite',
        'tag-wobble': 'tag-wobble 2.4s ease-in-out infinite',
        // Three passes, then it stops and stays out of the way for good.
        'hint-nudge': 'hint-nudge 1.5s ease-in-out 3',
      },
    },
  },
  plugins: [],
};

export default config;
