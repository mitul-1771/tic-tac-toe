'use client';

import type { Denomination } from '@/lib/currency';

/**
 * One note or coin, drawn as the real RBI specimen scan inside the flat
 * charcoal frame from the mockup.
 *
 * The hybrid is deliberate. DESIGN.md mandates strictly flat 2D, but a child
 * learning currency needs to recognise actual money rather than a numeral on a
 * coloured rectangle — so the scan supplies the recognition and the frame,
 * outline and offset fill keep it in the same visual language as everything
 * else on screen.
 *
 * `size` scales the artwork; the *hit area* is guaranteed separately by the
 * till's min-w-touch/min-h-touch, which carry the brief's 64px floor. Art
 * shrinking on a small screen must never shrink the target.
 *
 * `pressed` adds the offset-fill block that sinks when an ancestor .press-host
 * is active — DESIGN.md's stand-in for a drop shadow.
 */
export function CurrencyArt({
  denom,
  size = 'full',
  pressed = false,
}: {
  denom: Denomination;
  /** 'full' fills its parent; 'chip' is the smaller tray/ghost rendering. */
  size?: 'full' | 'chip';
  pressed?: boolean;
}) {
  if (denom.kind === 'note') return <NoteArt denom={denom} size={size} pressed={pressed} />;
  return <CoinArt denom={denom} size={size} pressed={pressed} />;
}

interface ArtProps {
  denom: Denomination;
  size: 'full' | 'chip';
  pressed: boolean;
}

function NoteArt({ denom, size, pressed }: ArtProps) {
  const chip = size === 'chip';

  return (
    <div
      className={`flex h-full w-full flex-col items-center justify-center border-ink ${
        pressed ? 'press-block' : ''
      } ${chip ? 'gap-0 rounded border-2 p-[2px]' : 'gap-u1 rounded border-4 p-u1'}`}
      style={{
        backgroundColor: denom.face,
        ['--press-color' as string]: denom.press,
      }}
    >
      {/* A real note is roughly 2.3:1 landscape while the till slot is nearer
          square, so the scan sits as a band across the middle with the frame
          colour showing above and below. Cropping to fill instead would cut the
          denomination numerals off the ends, which are the whole point. */}
      <div className="relative flex w-full items-center justify-center" style={{ minHeight: 0 }}>
        <img
          src={denom.img}
          alt=""
          className={`w-full object-contain ${chip ? 'rounded-sm' : 'rounded-sm border border-ink/40'}`}
          style={{ maxHeight: chip ? '100%' : 'calc(var(--u) * 9)' }}
        />
        {/* In the tray a note is only a few units wide and the printed numerals
            become unreadable, so the chip carries its own value badge. Without it
            a tray of four notes is impossible to check at a glance. */}
        {chip && (
          <span className="pointer-events-none absolute -bottom-[10%] -right-[6%] rounded-pill border border-ink bg-surface px-[0.3em] text-label-lg font-bold leading-tight text-ink">
            {denom.label}
          </span>
        )}
      </div>
      {!chip && (
        <span className="text-label-lg font-bold leading-none text-ink">{denom.label}</span>
      )}
    </div>
  );
}

function CoinArt({ denom, size, pressed }: ArtProps) {
  const chip = size === 'chip';

  return (
    <div className="relative grid h-full w-full place-items-center">
      <div
        className={`relative grid aspect-square place-items-center rounded-pill ${
          pressed ? 'press-block' : ''
        }`}
        style={{
          ['--press-color' as string]: denom.press,
          // Real coins differ in size; keeping that keeps the lesson honest.
          height: chip ? '100%' : `${denom.scale * 100}%`,
          width: chip ? '100%' : `${denom.scale * 100}%`,
        }}
      >
        <img src={denom.img} alt="" className="h-full w-full object-contain" />

        {/* Value badge. The scan already carries the numeral, but at 64px it is
            far too small for a six-year-old to read, and overlaying the middle
            would hide the coin's design — so it sits in the corner instead. */}
        {!chip && (
          <span
            className="pointer-events-none absolute bottom-0 right-0 grid place-items-center rounded-pill border-2 border-ink bg-surface text-label-lg font-bold leading-none text-ink"
            style={{ minWidth: '42%', height: '42%', paddingInline: '6%' }}
          >
            {denom.label}
          </span>
        )}
      </div>
    </div>
  );
}
