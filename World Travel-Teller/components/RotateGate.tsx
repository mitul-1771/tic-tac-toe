import { Icon } from './Icon';

/**
 * Shown instead of the game in portrait.
 *
 * Visibility is decided entirely by the `@media (orientation: portrait)` rule in
 * globals.css, not by JS — a matchMedia check would let a frame of unplayable
 * portrait layout paint before hydration, and would leave the game exposed
 * altogether if JS failed. This markup is always present and simply toggled.
 */
export function RotateGate() {
  return (
    <div className="rotate-gate fixed inset-0 z-[200] flex-col items-center justify-center gap-6 bg-secondary px-8 text-center">
      <Icon
        name="screen_rotation"
        className="animate-pulse text-on-secondary"
        style={{ fontSize: 'min(24vw, 104px)' }}
      />
      <h2
        className="font-bold uppercase leading-tight tracking-tight text-on-secondary"
        style={{ fontSize: 'min(8.5vw, 46px)' }}
      >
        Please rotate your device to play!
      </h2>
      <p className="text-secondary-fixed" style={{ fontSize: 'min(4.5vw, 20px)' }}>
        World Travel Teller is played sideways.
      </p>
    </div>
  );
}
