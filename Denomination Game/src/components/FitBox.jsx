import { useLayoutEffect, useRef, useState } from 'react';

/**
 * Scales its content down until it fits the available height. Never scales up.
 *
 * Several of the carnival cards are taller at design size than the play area
 * they sit in — the level-complete card is ~694px against ~504px of room — so
 * their primary button was being clipped off the bottom.
 *
 * Two details matter here:
 *
 *  - Centring is an explicit translate rather than flex/grid centring. Those only
 *    centre an item while it is *smaller* than its container; an oversized item
 *    is placed at the start instead, and scaling it about its own middle then
 *    leaves it hanging off the bottom. translate(-50%,-50%) resolves against the
 *    element's own untransformed size, so it is correct at any size.
 *  - `overhang` accounts for artwork that sits *above* the content box. The
 *    badges are absolutely positioned, so they contribute nothing to
 *    offsetHeight, and without it they ride up underneath the header.
 */
export default function FitBox({
  children,
  overhang = 0,
  margin = 12,
  className = '',
  innerClassName = '',
}) {
  const boxRef = useRef(null);
  const innerRef = useRef(null);
  const [fit, setFit] = useState(1);

  useLayoutEffect(() => {
    const box = boxRef.current;
    const inner = innerRef.current;
    if (!box || !inner) return;

    // offsetHeight, not getBoundingClientRect: both sides of this ratio need to
    // be layout pixels, and all of it renders inside the stage's scale transform.
    const measure = () => {
      const room = box.clientHeight - margin * 2;
      const needed = inner.offsetHeight + overhang;
      setFit(needed > room && needed > 0 ? room / needed : 1);
    };

    measure();
    // Catches late reflows — web fonts swapping in, or a card whose content
    // changes between levels.
    const ro = new ResizeObserver(measure);
    ro.observe(box);
    ro.observe(inner);
    return () => ro.disconnect();
  }, [overhang, margin]);

  return (
    <div ref={boxRef} className={`absolute inset-0 ${className}`}>
      <div
        ref={innerRef}
        className={`absolute left-1/2 top-1/2 ${innerClassName}`}
        style={{
          transform: `translate(-50%, -50%) translateY(${(overhang * fit) / 2}px) scale(${fit})`,
        }}
      >
        {children}
      </div>
    </div>
  );
}
