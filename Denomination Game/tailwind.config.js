/**
 * Design tokens ported directly from
 * stitch_indian_currency_kids_quest/tactile_play/DESIGN.md
 */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      /**
       * The game renders into a fixed 1000x600 stage (components/Stage.jsx) that
       * is scaled to fit the viewport, so there is only ever ONE layout. The
       * sm:/md: variants throughout the components describe *the stage*, not the
       * device, so they are pinned on.
       *
       * They previously behaved as accidental landscape-phone detection: `md:`
       * fired at 768px, and a phone in landscape is 844-932px wide, so phones
       * received the desktop layout inside ~390px of height.
       */
      screens: {
        sm: '0px',
        md: '0px',
      },
      colors: {
        // Carnival palette (the names used throughout the game)
        'carnival-red': '#d11a21',
        'carnival-red-dark': '#b3151c',
        'golden-yellow': '#f4c400',
        'golden-yellow-dark': '#e8a300',
        'candy-pink': '#e84e89',
        'sky-blue': '#5ce1e6',
        'ocean-blue': '#00579b',
        'bright-blue': '#008ce6',
        'deep-navy': '#001944',
        'grass-green': '#22c55e',
        'grass-green-dark': '#15803d',
        // Material-ish surface tokens from the design file
        surface: '#f5faff',
        'surface-container-lowest': '#ffffff',
        'on-surface': '#151d21',
        'error-container': '#ffdad6',
        'inverse-primary': '#afc6ff',
        primary: '#0057c3',
        'on-primary-fixed-variant': '#004299',
        error: '#ba1a1a',
      },
      fontFamily: {
        display: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        headline: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        body: ['"Be Vietnam Pro"', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        'display-lg': ['40px', { lineHeight: '48px', letterSpacing: '-0.02em', fontWeight: '800' }],
        'headline-lg': ['32px', { lineHeight: '40px', fontWeight: '700' }],
        'headline-md': ['24px', { lineHeight: '32px', fontWeight: '700' }],
        'headline-sm': ['20px', { lineHeight: '28px', fontWeight: '700' }],
        'body-lg': ['18px', { lineHeight: '28px', fontWeight: '500' }],
        'body-md': ['16px', { lineHeight: '24px', fontWeight: '500' }],
        'label-lg': ['14px', { lineHeight: '20px', letterSpacing: '0.02em', fontWeight: '700' }],
      },
      borderRadius: {
        DEFAULT: '1rem',
        md: '1.5rem',
        lg: '2rem',
        xl: '3rem',
      },
      spacing: {
        xs: '4px',
        base: '8px',
        sm: '12px',
        gutter: '16px',
        md: '24px',
        lg: '32px',
        xl: '48px',
        'margin-desktop': '64px',
        'margin-mobile': '20px',
      },
      keyframes: {
        'bounce-in': {
          '0%': { transform: 'scale(0.8)', opacity: '0' },
          '50%': { transform: 'scale(1.05)', opacity: '1' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
        float: {
          '0%,100%': { transform: 'translate(-50%, 0)' },
          '50%': { transform: 'translate(-50%, -10px)' },
        },
        'pulse-scale': {
          '0%,100%': { transform: 'scale(1)' },
          '50%': { transform: 'scale(1.05)' },
        },
        'shake-x': {
          '0%,100%': { transform: 'translateX(0) rotate(var(--rot,0deg))' },
          '20%': { transform: 'translateX(-10px) rotate(calc(var(--rot,0deg) - 6deg))' },
          '40%': { transform: 'translateX(10px) rotate(calc(var(--rot,0deg) + 6deg))' },
          '60%': { transform: 'translateX(-8px) rotate(calc(var(--rot,0deg) - 4deg))' },
          '80%': { transform: 'translateX(8px) rotate(calc(var(--rot,0deg) + 4deg))' },
        },
        'pop-out': {
          '0%': { transform: 'scale(1) rotate(var(--rot,0deg))', opacity: '1' },
          '60%': { transform: 'scale(1.45) rotate(12deg)', opacity: '1' },
          '100%': { transform: 'scale(1.7) rotate(20deg)', opacity: '0' },
        },
        'rise-fade': {
          '0%': { transform: 'translate(-50%, 0) scale(0.7)', opacity: '0' },
          '25%': { transform: 'translate(-50%, -20px) scale(1.15)', opacity: '1' },
          '100%': { transform: 'translate(-50%, -110px) scale(1)', opacity: '0' },
        },
        'cross-pop': {
          '0%': { transform: 'translate(-50%,-50%) scale(0) rotate(-30deg)', opacity: '0' },
          '40%': { transform: 'translate(-50%,-50%) scale(1.3) rotate(0deg)', opacity: '1' },
          '100%': { transform: 'translate(-50%,-50%) scale(1) rotate(0deg)', opacity: '0' },
        },
        // Stage-relative, not viewport-relative: vh would measure the real
        // viewport, so on a short landscape phone the confetti stopped short of
        // the bottom of the 600px stage instead of falling clear of it.
        'confetti-fall': {
          '0%': { transform: 'translateY(-60px) rotate(0deg)', opacity: '1' },
          '100%': { transform: 'translateY(660px) rotate(720deg)', opacity: '1' },
        },
        'heart-break': {
          '0%': { transform: 'scale(1)' },
          '30%': { transform: 'scale(1.4)' },
          '100%': { transform: 'scale(1)' },
        },
        'slide-in-right': {
          '0%': { transform: 'translateX(60px)', opacity: '0' },
          '100%': { transform: 'translateX(0)', opacity: '1' },
        },
      },
      animation: {
        'bounce-in': 'bounce-in 0.6s cubic-bezier(0.175,0.885,0.32,1.275) forwards',
        float: 'float 3s ease-in-out infinite',
        'pulse-scale': 'pulse-scale 2s ease-in-out infinite',
        'shake-x': 'shake-x 0.45s ease-in-out',
        'pop-out': 'pop-out 0.45s cubic-bezier(0.175,0.885,0.32,1.275) forwards',
        'rise-fade': 'rise-fade 1s ease-out forwards',
        'cross-pop': 'cross-pop 0.7s ease-out forwards',
        'heart-break': 'heart-break 0.5s ease-out',
        'slide-in-right': 'slide-in-right 0.4s ease-out forwards',
      },
    },
  },
  plugins: [],
}
