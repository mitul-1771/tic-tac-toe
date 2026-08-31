const BULBS = ['#f4c400', '#5ce1e6', '#e84e89', '#afc6ff'];

/**
 * The wire + pulsing bulbs slung below the header. Purely decorative, so it
 * never takes pointer events.
 */
export default function FairyLights({ count = 10 }) {
  return (
    <div className="pointer-events-none absolute -bottom-6 left-0 z-20 h-12 w-full">
      <svg
        className="absolute top-0 h-full w-full overflow-visible"
        preserveAspectRatio="none"
        viewBox="0 0 1000 40"
        aria-hidden="true"
      >
        <path
          d="M0,10 Q125,30 250,10 T500,10 T750,10 T1000,10"
          fill="none"
          stroke="#151d21"
          strokeWidth="2"
        />
      </svg>
      <div className="absolute top-0 flex h-full w-full items-start justify-around px-6 md:px-margin-desktop">
        {Array.from({ length: count }).map((_, i) => {
          const color = BULBS[i % BULBS.length];
          return (
            <div
              key={i}
              className={`h-3 w-3 animate-pulse rounded-full md:h-4 md:w-4 ${i % 2 ? 'mt-6' : 'mt-4'}`}
              style={{
                backgroundColor: color,
                boxShadow: `0 0 15px ${color}`,
                animationDelay: `${i * 0.2}s`,
              }}
            />
          );
        })}
      </div>
    </div>
  );
}
