import FairyLights from './FairyLights';
import Slingshot from './Slingshot';
import FitBox from './FitBox';

/** How far the slingshot badge pokes out above the top of the card. */
const BADGE_OVERHANG = 44;

export default function StartScreen({ best, onStart }) {
  return (
    <div className="relative h-full w-full overflow-hidden">
      <div className="sunburst absolute inset-0 z-0" />
      <div className="pointer-events-none absolute inset-0 z-30 border-[16px] border-golden-yellow md:border-[24px]" />

      {/* The card is taller than the play area at design size, so it fits itself
          in. Centring here can't be flex/grid — see FitBox. */}
      <FitBox
        overhang={BADGE_OVERHANG}
        className="z-20"
        innerClassName="w-[calc(100%-3rem)] max-w-[620px]"
      >
        <div className="relative animate-bounce-in">
        {/* Slingshot badge */}
        <div
          className="absolute left-1/2 z-30 h-[104px] w-[104px] -translate-x-1/2 animate-float drop-shadow-[0_12px_16px_rgba(0,0,0,0.3)]"
          style={{ top: -BADGE_OVERHANG }}
        >
          <div className="h-full w-full overflow-hidden rounded-full border-[8px] border-golden-yellow bg-white shadow-[0_16px_0_rgba(0,0,0,0.2)]">
            <Slingshot firing={false} className="h-full w-full" />
          </div>
        </div>

        <div className="relative overflow-hidden rounded-lg border-[12px] border-ocean-blue bg-bright-blue px-5 pb-5 pt-[68px] text-center shadow-[0_24px_0_rgba(0,87,155,0.5),inset_4px_8px_16px_rgba(255,255,255,0.45)]">
          <h1 className="font-display text-[34px] font-black uppercase leading-none tracking-tight text-carnival-red drop-shadow-[3px_3px_0px_#f4c400] md:text-[44px]">
            Rupee Carnival
          </h1>
          <p className="t-lead mx-auto mt-1.5 max-w-[95%] font-headline font-black text-white drop-shadow-[2px_2px_0px_rgba(0,0,0,0.25)]">
            Spot the right Rupee and score big!
          </p>

          <ol className="mx-auto mt-3 max-w-[460px] space-y-1 rounded-md border-4 border-white/70 bg-white/95 p-2.5 text-left">
            {[
              'Gebby asks for a note or coin',
              'Spot it & tap it',
              'Help Gebby find all his Rupees and score points!',
            ].map((line, i) => (
              <li key={i} className="flex items-start gap-3">
                <span className="t-caption mt-0.5 grid h-6 w-6 flex-shrink-0 place-items-center rounded-full bg-candy-pink font-display font-black text-white">
                  {i + 1}
                </span>
                <span className="t-body font-body font-semibold text-ocean-blue">{line}</span>
              </li>
            ))}
          </ol>

          {best > 0 && (
            <div className="mt-2 inline-flex items-center gap-2 rounded-full border-4 border-golden-yellow bg-carnival-red px-4 py-1.5 shadow-[0_6px_0_rgba(0,0,0,0.2)]">
              <span className="material-symbols-outlined icon-filled text-[24px] text-golden-yellow">star</span>
              <span className="t-label font-headline text-white">Best:</span>
              <span className="font-display text-[24px] font-black leading-none text-golden-yellow">
                {best.toLocaleString('en-IN')}
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={onStart}
            className="t-button btn-carnival mt-3 flex w-full items-center justify-center gap-2 bg-grass-green py-2.5 hover:bg-grass-green-dark"
            style={{ boxShadow: '0 12px 0 #15803d, inset 0 4px 8px rgba(255,255,255,0.4)' }}
          >
            <span className="material-symbols-outlined icon-filled text-[28px] text-golden-yellow">bolt</span>
            Start Playing
          </button>
        </div>
        </div>
      </FitBox>
    </div>
  );
}
