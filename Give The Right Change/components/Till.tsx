'use client';

import { coinsForLevel, notesForLevel, type Denomination } from '@/lib/currency';
import { CurrencyArt } from './CurrencyItem';

type Bind = (denomId: string) => Record<string, unknown>;

/**
 * The cash drawer: a row of notes over a row of coins, in the dark till body
 * from the mockup. Which denominations appear depends on the level — see
 * lib/currency notesForLevel/coinsForLevel.
 *
 * Rows wrap rather than being fixed at four columns. Once ₹200 and ₹500 join,
 * six slots across at the 64px minimum do not fit on a 667px-wide phone, so on a
 * narrow screen a row breaks onto a second line instead of squeezing the targets
 * below the floor the brief sets. justify-center keeps a short final line
 * balanced rather than stranded on the left.
 *
 * Every slot is a real <button> rather than a div with a handler, so the game is
 * keyboard- and screen-reader-reachable.
 */
export function Till({
  level,
  bind,
  activeId,
  disabled,
  hintDenomId,
}: {
  level: number;
  bind: Bind;
  activeId: string | null;
  disabled: boolean;
  /**
   * Denomination to nudge toward the tray, once, at the very start of a game —
   * a wordless "money goes over there". Null the rest of the time.
   */
  hintDenomId?: string | null;
}) {
  const notes = notesForLevel(level);
  const coins = coinsForLevel(level);

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-u2 rounded-lg border-4 border-ink bg-inverse-surface p-u2">
      <Row>
        {notes.map((d) => (
          <TillSlot
            key={d.id}
            denom={d}
            bind={bind}
            activeId={activeId}
            disabled={disabled}
            hint={hintDenomId === d.id}
          />
        ))}
      </Row>

      {/* Divider between the note and coin trays. */}
      <div className="h-u1 w-full shrink-0 rounded-pill bg-ink" />

      <Row>
        {coins.map((d) => (
          <TillSlot
            key={d.id}
            denom={d}
            bind={bind}
            activeId={activeId}
            disabled={disabled}
            hint={hintDenomId === d.id}
            coinWell
          />
        ))}
      </Row>
    </div>
  );
}

function Row({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-0 flex-1 flex-wrap content-center items-stretch justify-center gap-u1">
      {children}
    </div>
  );
}

function TillSlot({
  denom,
  bind,
  activeId,
  disabled,
  coinWell = false,
  hint = false,
}: {
  denom: Denomination;
  bind: Bind;
  activeId: string | null;
  disabled: boolean;
  /** Coins sit in a pale recess, as in the mockup; notes fill their slot. */
  coinWell?: boolean;
  hint?: boolean;
}) {
  const active = activeId === denom.id;

  return (
    <button
      type="button"
      disabled={disabled}
      aria-label={`Add a ${denom.spoken} to the tray`}
      {...bind(denom.id)}
      // The hint animation and .lift-active both own `transform`, so the hint is
      // dropped the moment a gesture starts on this slot rather than letting the
      // two fight over it.
      className={`press-host lift ${active ? 'lift-active' : hint ? 'animate-hint-nudge' : ''} grid min-h-touch min-w-touch place-items-center rounded p-0 touch-none disabled:opacity-60 ${
        coinWell ? 'border-4 border-ink bg-surface' : 'border-0'
      }`}
      style={{
        // Grow to share the row, but never below the 64px touch floor and never
        // so wide that four notes stretch into billboards on a desktop.
        flex: '1 1 max(64px, calc(var(--u) * 9))',
        maxWidth: 'calc(var(--u) * 19)',
        cursor: disabled ? 'default' : 'pointer',
      }}
    >
      <CurrencyArt denom={denom} pressed />
    </button>
  );
}
