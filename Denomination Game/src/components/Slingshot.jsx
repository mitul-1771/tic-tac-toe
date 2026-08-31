import { useEffect, useRef, useState } from 'react';

/**
 * The slingshot, drawn as SVG so the rubber band is a real animatable shape.
 *
 * Two states, as specified:
 *   EXTENDED  (at rest)  — pouch pulled back, bands taut, cupcake loaded
 *   SHOOTING  (on tap)   — pouch snaps forward between the prongs, pouch empty
 *
 * Everything is driven by one number, `t`:
 *   t = 1  fully pulled back (extended / loaded)
 *   t = 0  fully released (forward)
 *   t < 0  overshoot past the prongs, which is what sells the snap
 *
 * The band endpoints and pouch position are recomputed from `t` every frame, so
 * there's no reliance on CSS transitions of SVG geometry attributes (patchy
 * browser support). A tween runs only during a shot — ~500ms — so the cost is nil.
 */

// Geometry, in the 0..120 viewBox.
const PRONG_L = { x: 26, y: 32 };
const PRONG_R = { x: 94, y: 32 };
const POUCH_X = 60;
const POUCH_Y_BACK = 86; // t = 1
const POUCH_Y_FWD = 28; // t = 0

const lerp = (a, b, k) => a + (b - a) * k;
const easeOut = (k) => 1 - Math.pow(1 - k, 3);
const easeIn = (k) => k * k;

/**
 * Everything the drawing needs, derived from `t` alone. Exported so the
 * animation can be verified without mounting React.
 */
export function poseAt(t) {
  const pouchY = lerp(POUCH_Y_FWD, POUCH_Y_BACK, t);
  const loaded = t > 0.55;
  const slack = 1 - Math.max(0, Math.min(1, t));
  const bandWidth = lerp(7.5, 5.5, Math.max(0, t));
  const recoil = Math.max(0, -t) * 26;
  return {
    t,
    pouchY,
    loaded,
    slack,
    bandWidth,
    recoil,
    bowL: { x: lerp(PRONG_L.x, POUCH_X, 0.5) - 6 * slack, y: lerp(PRONG_L.y, pouchY, 0.5) },
    bowR: { x: lerp(PRONG_R.x, POUCH_X, 0.5) + 6 * slack, y: lerp(PRONG_R.y, pouchY, 0.5) },
    // How far the band has to stretch from each prong to the pouch.
    bandLen: Math.hypot(POUCH_X - PRONG_L.x, pouchY - PRONG_L.y),
  };
}

export const TIMING = { RELEASE_MS: 90, SETTLE_MS: 110, RELOAD_MS: 260, OVERSHOOT: -0.16 };

export default function Slingshot({ firing, pouchRef, className = '' }) {
  const [t, setT] = useState(1); // start loaded
  const raf = useRef(null);
  const from = useRef(1);
  const startedAt = useRef(0);
  const stage = useRef('idle'); // 'release' | 'settle' | 'reload'

  useEffect(() => {
    cancelAnimationFrame(raf.current);
    from.current = t;
    startedAt.current = performance.now();
    stage.current = firing ? 'release' : 'reload';

    // Release is fast and overshoots; reload is slower and eases back.
    const { RELEASE_MS, SETTLE_MS, RELOAD_MS, OVERSHOOT } = TIMING;

    const tick = () => {
      const elapsed = performance.now() - startedAt.current;

      if (stage.current === 'release') {
        const k = Math.min(1, elapsed / RELEASE_MS);
        setT(lerp(from.current, OVERSHOOT, easeOut(k)));
        if (k >= 1) {
          stage.current = 'settle';
          from.current = OVERSHOOT;
          startedAt.current = performance.now();
        }
      } else if (stage.current === 'settle') {
        // Bands twang back to neutral and wait there, empty, until reload.
        const k = Math.min(1, elapsed / SETTLE_MS);
        setT(lerp(from.current, 0, easeOut(k)));
        if (k >= 1) {
          stage.current = 'idle';
          return;
        }
      } else if (stage.current === 'reload') {
        const k = Math.min(1, elapsed / RELOAD_MS);
        setT(lerp(from.current, 1, easeIn(k)));
        if (k >= 1) {
          stage.current = 'idle';
          return;
        }
      } else {
        return;
      }
      raf.current = requestAnimationFrame(tick);
    };

    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
    // `t` intentionally omitted: we snapshot it into `from` at the start of a
    // tween and don't want the effect restarting on every frame.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [firing]);

  const { pouchY, loaded, bowL, bowR, bandWidth, recoil } = poseAt(t);
  const bodyTilt = recoil * 0.5;

  return (
    <svg
      viewBox="0 0 120 120"
      className={className}
      role="img"
      aria-label={loaded ? 'Slingshot loaded and ready' : 'Slingshot firing'}
    >
      <defs>
        <linearGradient id="woodFace" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#d99a55" />
          <stop offset="55%" stopColor="#c8813f" />
          <stop offset="100%" stopColor="#a3652c" />
        </linearGradient>
        <linearGradient id="bandFace" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#e8434c" />
          <stop offset="100%" stopColor="#b3151c" />
        </linearGradient>
      </defs>

      <g
        transform={`translate(0 ${recoil * 0.35}) rotate(${bodyTilt} 60 100)`}
        style={{ transition: 'none' }}
      >
        {/* ── Handle ── */}
        <rect x="51" y="66" width="18" height="46" rx="9" fill="#3d2412" />
        <rect x="52.5" y="67" width="15" height="43" rx="7.5" fill="url(#woodFace)" />
        {/* decorative bindings, echoing the original illustration */}
        <rect x="52.5" y="80" width="15" height="4" fill="#f4c400" />
        <rect x="52.5" y="86" width="15" height="4" fill="#5ce1e6" />
        <rect x="52.5" y="92" width="15" height="4" fill="#e84e89" />

        {/* ── Fork arms ── */}
        {[
          { tip: PRONG_L, c1: { x: 44, y: 52 }, c2: { x: 28, y: 50 } },
          { tip: PRONG_R, c1: { x: 76, y: 52 }, c2: { x: 92, y: 50 } },
        ].map((arm, i) => (
          <g key={i}>
            <path
              d={`M60 72 C ${arm.c1.x} ${arm.c1.y}, ${arm.c2.x} ${arm.c2.y}, ${arm.tip.x} ${arm.tip.y}`}
              stroke="#3d2412"
              strokeWidth="15"
              strokeLinecap="round"
              fill="none"
            />
            <path
              d={`M60 72 C ${arm.c1.x} ${arm.c1.y}, ${arm.c2.x} ${arm.c2.y}, ${arm.tip.x} ${arm.tip.y}`}
              stroke="url(#woodFace)"
              strokeWidth="10"
              strokeLinecap="round"
              fill="none"
            />
          </g>
        ))}

        {/* ── Prong caps ── */}
        {[PRONG_L, PRONG_R].map((p, i) => (
          <g key={i}>
            <circle cx={p.x} cy={p.y} r="8.5" fill="#3d2412" />
            <circle cx={p.x} cy={p.y} r="6.5" fill="#c8813f" />
            <circle cx={p.x} cy={p.y - 1} r="3.5" fill="#8a5626" />
          </g>
        ))}

        {/* ── Rubber bands (the animated part) ── */}
        {[
          { p: PRONG_L, bow: bowL },
          { p: PRONG_R, bow: bowR },
        ].map((b, i) => (
          <path
            key={i}
            d={`M ${b.p.x} ${b.p.y} Q ${b.bow.x} ${b.bow.y} ${POUCH_X} ${pouchY}`}
            stroke="url(#bandFace)"
            strokeWidth={bandWidth} // thins as it stretches
            strokeLinecap="round"
            fill="none"
          />
        ))}

        {/* ── Pouch + payload ── */}
        <g transform={`translate(${POUCH_X} ${pouchY})`}>
          <ellipse cx="0" cy="0" rx="11" ry="8" fill="#3d2412" />
          <ellipse cx="0" cy="-0.5" rx="9" ry="6.5" fill="#7a4a24" />
          {loaded && (
            <text
              x="0"
              y="1"
              textAnchor="middle"
              dominantBaseline="middle"
              fontSize="17"
              style={{ pointerEvents: 'none' }}
            >
              🧁
            </text>
          )}
        </g>

        {/* Invisible anchor the game reads to launch the cupcake from the pouch. */}
        <circle ref={pouchRef} cx={POUCH_X} cy={pouchY} r="1" fill="transparent" />
      </g>
    </svg>
  );
}
