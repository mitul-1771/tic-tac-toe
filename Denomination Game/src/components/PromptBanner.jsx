import { CONFIG } from '../config';

/**
 * The task, shown large and centred at the top of the booth.
 *
 * Replaces the small speech bubble, which was too easy to miss. A picture of the
 * target sits next to its name so a child who can't yet read fluently still
 * knows exactly what to hunt for.
 *
 * `flash` briefly turns the banner red when the target is missed, so the life
 * lost is visibly connected to *this* item rather than feeling arbitrary.
 */
export default function PromptBanner({ item, flash }) {
  if (!item) return null;
  const isNote = item.kind === 'note';
  // Scale the thumbnail to a consistent height, width from its own aspect.
  const h = isNote ? 46 : 54;
  const w = isNote ? Math.round(h * (item.aspect || 2.2)) : Math.round(h * (item.aspect || 1));

  return (
    <div className="pointer-events-none absolute left-1/2 top-2 z-40 -translate-x-1/2 md:top-3">
      <div
        className={`flex items-center gap-3 rounded-full border-[6px] px-4 py-2 shadow-[0_10px_0_rgba(0,0,0,0.25),inset_0_4px_10px_rgba(255,255,255,0.35)] transition-colors duration-200 md:gap-4 md:px-6 md:py-3 ${
          flash ? 'border-white bg-carnival-red' : 'border-golden-yellow bg-ocean-blue'
        }`}
      >
        <span className="t-label font-display font-black uppercase tracking-wide text-white">
          {flash ? 'Missed!' : 'Find this'}
        </span>

        {CONFIG.showPromptImage && item.img && (
          <span
            className="overflow-hidden rounded-[7px] bg-white/90"
            style={{
              width: w,
              height: h,
              border: `3px solid ${flash ? '#ffffff' : '#f4c400'}`,
              boxShadow: '0 3px 8px rgba(0,0,0,0.3)',
            }}
          >
            <img
              src={item.img}
              alt=""
              draggable="false"
              className="h-full w-full object-contain"
            />
          </span>
        )}

        <span className="font-display text-[22px] font-black leading-none text-golden-yellow md:text-[30px]">
          {item.label}
        </span>
        <span className="t-caption font-body font-bold uppercase tracking-wider text-white/85">
          {isNote ? 'note' : 'coin'}
        </span>
      </div>
    </div>
  );
}
