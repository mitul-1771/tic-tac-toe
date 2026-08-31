'use client';

import { Icon } from './Icon';

export function IntroScreen({ best, onStart }: { best: number; onStart: () => void }) {
  return (
    <div className="relative h-full w-full overflow-hidden">
      <div
        className="absolute inset-0 z-0 bg-cover bg-center"
        style={{ backgroundImage: "url('/backgrounds/world-map.webp')" }}
      />

      <div className="relative z-10 flex h-full w-full flex-col items-center justify-center gap-u5 px-margin-edge">
        {/* Title card with Gebby standing at its corner, as in the mockup. */}
        <div className="relative animate-bounce-in">
          {/*
            Fixed width rather than sized to its text. Hugging the title left no
            inset, so Gebby — who hangs off the bottom-left corner as in the
            mockup — sat straight on top of the "W".
          */}
          <div
            className="press rounded-xl border-8 border-ink bg-surface-container-lowest px-u12 py-u6"
            style={{
              ['--press' as string]: 'max(6px, calc(var(--u) * 1.2))',
              width: 'calc(var(--u) * 92)',
              maxWidth: '86vw',
            }}
          >
            <h1
              className="text-center text-headline-xl uppercase leading-[1.05] tracking-tight text-primary"
              style={{ textShadow: '3px 3px 0 #001e31' }}
            >
              World Travel
              <br />
              Teller!
            </h1>
          </div>

          {/*
            The bob animation is on the inner img, not this wrapper. An
            `animation` driving `transform` overrides any transform on the same
            node, so putting both here silently discarded the offset — and it
            would have reappeared only under prefers-reduced-motion, when the
            animation stops. Layout must not depend on whether animation runs.
          */}
          <div
            className="pointer-events-none absolute bottom-0 left-0"
            style={{
              height: 'calc(var(--u) * 26)',
              transform: 'translate(-26%, 20%)',
            }}
          >
            <img
              src="/gebby/gebby-stand.webp"
              alt="Gebby the bear"
              className="h-full w-auto animate-gebby-bob"
              style={{ transformOrigin: 'bottom center' }}
            />
          </div>
        </div>

        <button
          type="button"
          onClick={onStart}
          className="press-go flex items-center gap-u3 rounded-pill border-8 border-ink bg-go px-u16 py-u3 uppercase tracking-wide text-ink hover:bg-[#22c55e]"
          style={{ minHeight: 'max(64px, calc(var(--u) * 13))' }}
        >
          <span className="text-headline-xl leading-none">Start Rush!</span>
          <Icon name="flight_takeoff" style={{ fontSize: 'max(22px, calc(var(--u) * 5.5))' }} />
        </button>

        {best > 0 && (
          <div className="press flex items-center gap-u2 rounded-pill border-4 border-ink bg-primary-fixed-dim px-u5 py-u1">
            <Icon
              name="star"
              className="text-[#ffbe0b]"
              style={{ fontSize: 'max(15px, calc(var(--u) * 3.4))' }}
            />
            <span className="text-label-bold uppercase text-on-primary-fixed">Best: {best}</span>
          </div>
        )}
      </div>
    </div>
  );
}
