'use client';

import { forwardRef } from 'react';
import { BY_ID, type Denomination } from '@/lib/currency';
import type { TrayItem } from '@/lib/game';
import { CurrencyArt } from './CurrencyItem';
import { Icon } from './Icon';

/**
 * The recessed change tray: the drop target, and a running total.
 *
 * Showing the total is a deliberate addition to the mockup. Without it the child
 * has to hold a sum in their head while hunting the till, which turns a currency
 * exercise into a memory test — and when they get it wrong they never learn
 * which part was wrong. With it, the tray becomes the feedback loop.
 */
export const ChangeTray = forwardRef<
  HTMLDivElement,
  {
    items: TrayItem[];
    target: number;
    shake: boolean;
    disabled: boolean;
    dragActive: boolean;
    onRemove: (uid: number) => void;
    onClear: () => void;
  }
>(function ChangeTray({ items, target, shake, disabled, dragActive, onRemove, onClear }, ref) {
  const total = items.reduce((sum, it) => sum + (BY_ID[it.denomId]?.value ?? 0), 0);
  const exact = total === target && items.length > 0;
  const over = total > target;

  return (
    <div
      className={`relative z-30 flex w-full flex-col items-center rounded-t-xl border-4 border-b-0 border-ink bg-tertiary-container px-u3 pb-u2 pt-u2 ${
        shake ? 'animate-shake-x' : ''
      }`}
    >
      {/* Wraps rather than overflowing: on a small screen the label, the running
          total and the Clear button do not fit on one line. */}
      <div className="mb-u1 flex w-full flex-wrap items-center justify-between gap-x-u2 gap-y-[2px]">
        <span className="text-label-lg uppercase tracking-widest text-on-tertiary-container/85">
          Change Tray
        </span>

        <div className="flex items-center gap-u2">
          {/* Running total, colour-coded against the target. */}
          <span
            data-testid="tray-total"
            className={`rounded-pill border-2 px-u2 py-[2px] text-label-lg tabular-nums ${
              exact
                ? 'border-ink bg-secondary-container text-ink'
                : over
                  ? 'border-on-error-container bg-error-container text-on-error-container'
                  : 'border-ink bg-surface text-ink'
            }`}
          >
            ₹{total} / ₹{target}
          </span>

          <button
            type="button"
            onClick={onClear}
            disabled={disabled || items.length === 0}
            aria-label="Clear the change tray"
            className="press flex shrink-0 items-center gap-u1 rounded-pill border-2 border-ink bg-surface px-u2 py-[2px] text-label-lg uppercase tracking-wider text-ink disabled:opacity-40"
          >
            <Icon name="backspace" className="text-ink" style={{ fontSize: 'max(12px, calc(var(--u) * 2.6))' }} />
            Clear
          </button>
        </div>
      </div>

      {/* The drop zone itself. Highlights while something is being dragged. */}
      <div
        ref={ref}
        className={`relative flex w-full flex-1 flex-wrap content-start items-start gap-u2 overflow-hidden rounded-lg border-4 bg-tertiary p-u2 transition-colors ${
          dragActive ? 'border-secondary-container bg-tertiary/80' : 'border-ink'
        }`}
        style={{ minHeight: 'calc(var(--u) * 16)' }}
      >
        {items.length === 0 && (
          <span className="pointer-events-none absolute inset-0 grid place-items-center text-label-lg uppercase tracking-wider text-on-tertiary-container/45">
            Tap or drag money here
          </span>
        )}

        {items.map((item) => {
          const denom = BY_ID[item.denomId] as Denomination | undefined;
          if (!denom) return null;
          return (
            <button
              key={item.uid}
              type="button"
              disabled={disabled}
              onClick={() => onRemove(item.uid)}
              aria-label={`Remove the ${denom.spoken} from the tray`}
              title="Tap to take it back"
              className="press-host lift grid shrink-0 animate-pop-in place-items-center rounded border-0 p-0 hover:brightness-105"
              style={{
                // Notes read wider than coins, as they do in the hand.
                width: denom.kind === 'note' ? 'calc(var(--u) * 11)' : 'calc(var(--u) * 6.5)',
                height: 'calc(var(--u) * 6.5)',
                cursor: disabled ? 'default' : 'pointer',
              }}
            >
              <CurrencyArt denom={denom} size="chip" pressed />
            </button>
          );
        })}
      </div>
    </div>
  );
});
