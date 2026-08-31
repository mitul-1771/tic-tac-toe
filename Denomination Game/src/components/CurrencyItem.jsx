import { CONFIG } from '../config';

/**
 * One note or coin on the belt.
 *
 * The visual size follows the real denomination (see data/currency.js), but the
 * *button* is always at least CONFIG.minHitboxPx square — the brief's 80×80
 * requirement — so a ₹1 coin drawn small is still comfortably tappable by a
 * child. The artwork is centred inside that hit area with pointer-events on the
 * button, not the art.
 */
export default function CurrencyItem({ itemKey, item, x, y, rotation, state, onHit }) {
  const isNote = item.kind === 'note';
  const artH = isNote ? item.h : item.d;
  const artW = isNote ? item.w : Math.round(item.d * (item.aspect || 1));

  // Grow the hit area if the art is smaller than the minimum.
  const hitW = Math.max(artW, CONFIG.minHitboxPx);
  const hitH = Math.max(artH, CONFIG.minHitboxPx);

  // Feedback animations. `--rot` lets the shake keyframes preserve the tilt.
  const anim =
    state === 'correct' ? 'animate-pop-out' : state === 'wrong' ? 'animate-shake-x' : '';

  return (
    <button
      type="button"
      aria-label={item.spoken}
      data-key={itemKey}
      onPointerDown={(e) => {
        e.preventDefault();
        onHit?.(item, e.currentTarget, itemKey);
      }}
      className={`absolute grid place-items-center border-0 bg-transparent p-0 ${anim}`}
      style={{
        left: x,
        bottom: y,
        width: hitW,
        height: hitH,
        transform: `translateX(-50%) rotate(${rotation}deg)`,
        '--rot': `${rotation}deg`,
        cursor: 'pointer',
        zIndex: 12,
        // Nothing should be clipped by the belt while it animates outward.
        willChange: 'transform',
      }}
    >
      {isNote
        ? item.img
          ? <NotePhoto item={item} />
          : <NoteArt item={item} />
        : item.img
          ? <CoinPhoto item={item} />
          : <CoinArt item={item} />}
    </button>
  );
}

/**
 * A real RBI specimen scan, framed to match the tactile carnival styling:
 * thick border, solid offset shadow, soft corners. object-cover with a
 * matching aspect ratio so the note never distorts.
 */
function NotePhoto({ item }) {
  return (
    <div
      className="overflow-hidden rounded-[12px]"
      style={{
        width: item.w,
        height: item.h,
        border: `5px solid ${item.edge}`,
        boxShadow: `0 10px 0 ${hexA(item.edge, 0.55)}, inset 0 2px 6px rgba(255,255,255,0.35)`,
        backgroundColor: item.face,
      }}
    >
      <img
        src={item.img}
        alt=""
        draggable="false"
        className="pointer-events-none h-full w-full object-cover"
        style={{ imageRendering: 'auto' }}
      />
    </div>
  );
}

/**
 * A real coin photo. These PNGs have transparent backgrounds and their own
 * milled edge, so they get a soft drop-shadow instead of the notes' hard border
 * and offset shadow — a drawn frame around a photographed coin looks wrong.
 */
function CoinPhoto({ item }) {
  const w = Math.round(item.d * (item.aspect || 1));
  return (
    <img
      src={item.img}
      alt=""
      draggable="false"
      className="pointer-events-none select-none"
      style={{
        width: w,
        height: item.d,
        filter: `drop-shadow(0 7px 0 ${hexA(item.edge, 0.5)}) drop-shadow(0 2px 3px rgba(0,0,0,0.35))`,
      }}
    />
  );
}

function NoteArt({ item }) {
  return (
    <div
      className="grid place-items-center rounded-[14px] transition-transform duration-150"
      style={{
        width: item.w,
        height: item.h,
        background: `linear-gradient(150deg, ${item.faceTo} 0%, ${item.face} 55%, ${item.faceTo} 100%)`,
        border: `5px solid ${item.edge}`,
        boxShadow: `0 10px 0 ${hexA(item.edge, 0.55)}, inset 2px 4px 10px rgba(255,255,255,0.75)`,
      }}
    >
      {/* Denomination, plus a couple of cues that hint at a real banknote. */}
      <span
        className="font-display font-black leading-none"
        style={{ color: item.ink, fontSize: item.value >= 100 ? 30 : 34 }}
      >
        {item.label}
      </span>
      <span
        className="absolute left-2 top-1.5 font-body font-bold uppercase"
        style={{ color: hexA(item.ink, 0.65), fontSize: 7, letterSpacing: '0.06em' }}
      >
        Note
      </span>
      {/* Faint guilloche-ish stripes for texture */}
      <span
        className="pointer-events-none absolute inset-0 rounded-[9px] opacity-25"
        style={{
          backgroundImage: `repeating-linear-gradient(115deg, ${hexA(item.ink, 0.5)} 0 1px, transparent 1px 7px)`,
        }}
      />
    </div>
  );
}

function CoinArt({ item }) {
  const hasRing = !!item.ring;
  // The ₹20 is 12-sided in real life.
  const clip =
    item.sides === 12
      ? 'polygon(50% 0%,75% 6.7%,93.3% 25%,100% 50%,93.3% 75%,75% 93.3%,50% 100%,25% 93.3%,6.7% 75%,0% 50%,6.7% 25%,25% 6.7%)'
      : undefined;

  return (
    <div
      className="relative grid place-items-center"
      style={{
        width: item.d,
        height: item.d,
        borderRadius: clip ? 0 : '9999px',
        clipPath: clip,
        background: hasRing
          ? `radial-gradient(circle at 50% 50%, ${item.faceTo} 0 58%, ${item.ring} 58% 100%)`
          : `radial-gradient(circle at 35% 30%, ${item.faceTo} 0%, ${item.face} 70%)`,
        border: `5px solid ${hasRing ? item.ringEdge : item.edge}`,
        boxShadow: `0 10px 0 ${hexA(hasRing ? item.ringEdge : item.edge, 0.7)}, inset 3px 4px 10px rgba(255,255,255,0.8)`,
      }}
    >
      <span
        className="font-display font-black leading-none"
        style={{ color: item.ink, fontSize: item.value >= 10 ? 26 : 30 }}
      >
        {item.label}
      </span>
      {/* Milled edge ticks, so a coin reads as a coin at a glance */}
      {!clip && (
        <span
          className="pointer-events-none absolute inset-[3px] rounded-full opacity-40"
          style={{
            backgroundImage: `repeating-conic-gradient(from 0deg, ${hexA(item.edge, 0.9)} 0deg 3deg, transparent 3deg 9deg)`,
            maskImage: 'radial-gradient(circle, transparent 76%, black 78%)',
            WebkitMaskImage: 'radial-gradient(circle, transparent 76%, black 78%)',
          }}
        />
      )}
    </div>
  );
}

/** #rrggbb + alpha → rgba() string. */
function hexA(hex, a) {
  const h = hex.replace('#', '');
  const n = parseInt(
    h.length === 3
      ? h
          .split('')
          .map((c) => c + c)
          .join('')
      : h,
    16
  );
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return `rgba(${r},${g},${b},${a})`;
}
