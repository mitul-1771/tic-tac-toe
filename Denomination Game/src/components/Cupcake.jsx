import { useEffect, useRef, useState } from 'react';
import { CONFIG } from '../config';

/**
 * The thrown cupcake.
 *
 * Flies from the slingshot to the coordinates captured at the moment of the tap
 * — deliberately *not* tracking the moving item, per the brief ("immediately
 * capture its current position"). That also makes the throw feel fair: it lands
 * where the child aimed.
 *
 * Both coordinates are viewport-fixed, so this renders in a portal-ish fixed
 * layer and doesn't care about the belt's transforms.
 */
export default function Cupcake({ from, to, onArrive }) {
  const [pos, setPos] = useState(from);
  const arrived = useRef(false);

  useEffect(() => {
    // One frame at the start position, then transition to the target so the
    // browser has something to interpolate from.
    const id = requestAnimationFrame(() => setPos(to));
    const timer = setTimeout(() => {
      if (!arrived.current) {
        arrived.current = true;
        onArrive?.();
      }
    }, CONFIG.cupcakeFlightMs + 20);
    return () => {
      cancelAnimationFrame(id);
      clearTimeout(timer);
    };
  }, [to, onArrive]);

  const flying = pos !== from;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed z-[100] select-none"
      style={{
        left: pos.x,
        top: pos.y,
        // Rendered outside the stage transform (see GameScreen's portal), so it
        // has to track the stage scale itself or it looks huge on a phone.
        fontSize: 'calc(44px * var(--stage-scale, 1))',
        // Arc: the Y easing overshoots upward first, X stays linear.
        transition: `left ${CONFIG.cupcakeFlightMs}ms linear, top ${CONFIG.cupcakeFlightMs}ms cubic-bezier(0.5,-0.55,1,1), transform ${CONFIG.cupcakeFlightMs}ms linear`,
        transform: `translate(-50%,-50%) rotate(${flying ? 540 : 0}deg) scale(${flying ? 1.35 : 0.7})`,
        filter: 'drop-shadow(0 8px 8px rgba(0,0,0,0.3))',
      }}
    >
      🧁
    </div>
  );
}
