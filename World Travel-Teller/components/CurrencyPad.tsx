'use client';

import { CURRENCIES } from '@/lib/countries';
import { Icon } from './Icon';

/**
 * The six currency keys on Gebby's desk.
 *
 * Real <button> elements rather than divs with handlers, so the game is
 * keyboard- and screen-reader-reachable. Each carries min-w-touch/min-h-touch,
 * which is DESIGN.md's 64px floor expressed as max(64px, 9u) — the glyph inside
 * may scale down on a small screen, the target may not.
 *
 * The keys are static: all six always present in the same order. That matters
 * more than it sounds — a child learns their positions, and shuffling them would
 * turn a knowledge question into a search task.
 *
 * Each key names its currency under the symbol. A five-year-old cannot yet read
 * "฿" as "Baht", and the word is the thing being taught; the symbol alone only
 * teaches shape-matching.
 */
export function CurrencyPad({
  onPick,
  disabled,
  correctId,
  wrongId,
  wrongTick,
  compact = false,
  limit,
}: {
  onPick: (currencyId: string) => void;
  disabled: boolean;
  /** Set while the answer is being celebrated, so that key can go green. */
  correctId?: string | null;
  /** The key just tapped wrongly, so it can flash red. */
  wrongId?: string | null;
  /** Changes per wrong answer, to restart the flash. */
  wrongTick?: number;
  /** Non-interactive miniature, for the tutorial figure. */
  compact?: boolean;
  /**
   * Show only the first N keys. The tutorial figure needs to demonstrate "symbol
   * plus name", which two or three keys do legibly — all six squeezed into the
   * figure box left the names overflowing their keys.
   */
  limit?: number;
}) {
  const keys = limit ? CURRENCIES.slice(0, limit) : CURRENCIES;

  return (
    <div
      className={`flex w-full shrink-0 items-center justify-center border-ink bg-outline-variant ${
        compact ? 'rounded-lg border-4 px-u2 py-u2' : 'border-t-4 px-margin-edge py-u3'
      }`}
    >
      <div
        className={`flex w-full items-stretch justify-center ${compact ? 'gap-u1' : 'gap-gutter'}`}
        style={{ maxWidth: compact ? undefined : 'calc(var(--u) * 150)' }}
      >
        {keys.map((currency) => {
          const isCorrect = correctId === currency.id;
          const isWrong = wrongId === currency.id;

          return (
            <button
              key={currency.id}
              type="button"
              // Compact is a figure, not a control, so it is made inert with
              // pointer-events rather than `disabled` — the disabled state carries
              // a desaturation filter, which would show the child a washed-out
              // version of the keys they are about to be given.
              disabled={compact ? undefined : disabled}
              tabIndex={compact ? -1 : undefined}
              aria-hidden={compact ? true : undefined}
              onClick={() => onPick(currency.id)}
              aria-label={currency.name}
              data-currency={compact ? undefined : currency.id}
              className={`key relative flex flex-1 flex-col items-center justify-center gap-u1 rounded-xl border-4 border-ink ${
                compact ? 'pointer-events-none' : 'min-h-touch min-w-touch'
              } ${isCorrect ? 'animate-key-correct' : ''}`}
              style={{
                backgroundColor: currency.fill,
                maxWidth: compact ? 'calc(var(--u) * 17)' : 'calc(var(--u) * 22)',
                paddingBlock: compact ? 'calc(var(--u) * 1)' : 'calc(var(--u) * 1.5)',
                cursor: disabled ? 'default' : 'pointer',
              }}
            >
              <span
                className="key-glyph block leading-none text-ink"
                style={{ fontSize: compact ? 'max(16px, calc(var(--u) * 4))' : undefined }}
              >
                <span className={compact ? '' : 'text-glyph-xl'}>{currency.symbol}</span>
              </span>

              <span
                className="block uppercase leading-none tracking-wide text-ink/80"
                style={{
                  fontSize: compact
                    ? 'max(6px, calc(var(--u) * 1.3))'
                    : 'max(9px, calc(var(--u) * 2))',
                  fontWeight: 800,
                }}
              >
                {currency.name}
              </span>

              {/* Green tick stamped over the key that was right. */}
              {isCorrect && (
                <span className="pointer-events-none absolute inset-0 grid place-items-center rounded-xl bg-go/70">
                  <Icon
                    name="check_circle"
                    className="animate-pop-in text-ink"
                    style={{ fontSize: 'max(26px, calc(var(--u) * 7))' }}
                  />
                </span>
              )}

              {/* Red wash over the key that was wrong. Keyed on wrongTick so
                  tapping the same wrong key twice replays it. */}
              {isWrong && (
                <span
                  key={`w-${wrongTick}`}
                  className="pointer-events-none absolute inset-0 animate-key-wrong rounded-xl bg-error"
                />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
