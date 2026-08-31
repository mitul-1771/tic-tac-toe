import { useEffect, useState } from 'react';

/**
 * The fixed play surface.
 *
 * The game is a carnival booth drawn at one size: STAGE_W x STAGE_H. Rather than
 * reflowing that layout per device — which is what the old `md:` breakpoints
 * tried and failed to do, because they key off viewport *width* while the
 * constrained axis in landscape is *height* — the whole stage is drawn at its
 * design size and scaled to fit with a single transform.
 *
 * Two things fall out of this for free:
 *
 *  - Every child keeps its design-time pixel geometry, so the note/coin sizes in
 *    data/currency.js and the hitbox minimum in config.js stay meaningful.
 *  - The conveyor belt is always STAGE_W wide, so travel distance — and with it
 *    the reaction time the speed curve in config.js was tuned against — is
 *    identical on every device.
 *
 * The scale is published as `--stage-scale` on the document root, because the
 * projectile and the floating +10 / ✗ marks render in a viewport-fixed layer
 * *outside* this transform (they're positioned from getBoundingClientRect, which
 * already reports post-transform coordinates) and so must size themselves.
 */
/**
 * Height is the design anchor and never changes: it's the axis that was broken,
 * and the booth's vertical geometry — belt zone, shelf, booth base, slingshot —
 * is all expressed as percentages of it.
 */
export const STAGE_H = 600;

/**
 * Width follows the viewport's aspect ratio so the stage fills the screen edge
 * to edge instead of letterboxing. A phone in landscape is about 2.16:1, which
 * against a fixed 1000x600 stage left ~97px of dead bar down each side.
 *
 * The clamps stop the booth becoming absurd on very wide or very square
 * displays; hitting a clamp reintroduces a small bar on that axis, which is the
 * right trade at those extremes. 900–1800 covers roughly 1.5:1 to 3:1, i.e.
 * every phone, tablet and laptop in normal use.
 */
const MIN_STAGE_W = 900;
const MAX_STAGE_W = 1800;

/**
 * Don't scale past this. The note scans are 560px wide and the coins 260px,
 * against design sizes of 187–255px and 97–118px, so there is a little over 2x
 * of headroom before upscaling starts to soften the artwork.
 */
const MAX_SCALE = 2;

/** Stage size and scale for a viewport. */
export function stageMetrics(vw, vh) {
  const w = Math.min(MAX_STAGE_W, Math.max(MIN_STAGE_W, Math.round((vw / vh) * STAGE_H)));
  // Within the clamps these two terms are equal, so the stage fills exactly.
  return { w, h: STAGE_H, scale: Math.min(vw / w, vh / STAGE_H, MAX_SCALE) };
}

export default function Stage({ children }) {
  const [{ w, scale }, setBox] = useState(() => ({ w: MIN_STAGE_W, scale: 1 }));

  useEffect(() => {
    const fit = () => {
      // visualViewport reports the area actually visible, which on mobile
      // shrinks as the browser chrome slides in. innerWidth/innerHeight do not,
      // which is how the slingshot ended up underneath Safari's toolbar.
      const vw = window.visualViewport?.width ?? window.innerWidth;
      const vh = window.visualViewport?.height ?? window.innerHeight;
      const next = stageMetrics(vw, vh);

      setBox({ w: next.w, scale: next.scale });
      document.documentElement.style.setProperty('--stage-scale', String(next.scale));
    };

    fit();
    window.addEventListener('resize', fit);
    window.addEventListener('orientationchange', fit);
    window.visualViewport?.addEventListener('resize', fit);
    window.visualViewport?.addEventListener('scroll', fit);
    return () => {
      window.removeEventListener('resize', fit);
      window.removeEventListener('orientationchange', fit);
      window.visualViewport?.removeEventListener('resize', fit);
      window.visualViewport?.removeEventListener('scroll', fit);
    };
  }, []);

  return (
    <div className="fixed inset-0 overflow-hidden bg-deep-navy">
      {/* The layout box stays STAGE_W x STAGE_H and is centred with an explicit
          translate rather than `grid place-items-center`. Flex/grid centring only
          works while the item is *smaller* than the container: a 1000x600 box in
          a 667x375 viewport overflows, gets placed at the origin instead, and
          then scaling about its own centre leaves it offset down and right.
          translate(-50%,-50%) resolves against the element's own untransformed
          size, so it centres correctly at any size. */}
      <div
        className="absolute left-1/2 top-1/2"
        style={{
          width: w,
          height: STAGE_H,
          transform: `translate(-50%, -50%) scale(${scale})`,
        }}
      >
        {children}
      </div>
    </div>
  );
}

/** Largest scale at which the stage still fits the given viewport. */
export function scaleFor(vw, vh) {
  return stageMetrics(vw, vh).scale;
}
