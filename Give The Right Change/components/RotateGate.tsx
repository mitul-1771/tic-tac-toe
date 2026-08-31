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
    <div className="rotate-gate fixed inset-0 z-[200] flex-col items-center justify-center gap-6 bg-primary px-8 text-center">
      <Icon
        name="screen_rotation"
        className="animate-pulse text-on-primary"
        style={{ fontSize: 'min(22vw, 96px)' }}
      />
      <h2
        className="font-bold uppercase leading-tight tracking-wide text-on-primary"
        style={{ fontSize: 'min(8vw, 44px)' }}
      >
        Please rotate your device to play!
      </h2>
      <p className="text-primary-fixed" style={{ fontSize: 'min(4.5vw, 20px)' }}>
        Change Maker! is played sideways.
      </p>
    </div>
  );
}
