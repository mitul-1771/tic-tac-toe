'use client';

import { useCallback, useRef, useState } from 'react';

export interface Ghost {
  denomId: string;
  x: number;
  y: number;
  /** False until the pointer has travelled past the slop threshold. */
  moved: boolean;
}

/** Pointer travel, in px, before a press counts as a drag rather than a tap. */
const SLOP = 10;

/**
 * One pointer gesture serving both interactions the brief asks for.
 *
 * Press and release without moving is a tap, and delivers. Press, move and
 * release over the drop zone is a drag, and delivers. Release anywhere else
 * cancels. Children do both — a deliberate tap on a tablet and a hesitant drag
 * with a finger already on the glass — and treating them as one gesture means
 * neither can leave the item half-picked-up.
 *
 * The live gesture lives in a ref, with state only mirroring it for the ghost's
 * sake. Deciding inside a setState updater would put a side effect (delivering
 * the item) somewhere StrictMode deliberately double-invokes, which would post
 * every coin twice in development.
 */
export function useTapOrDrag({
  enabled,
  dropRef,
  onDeliver,
}: {
  enabled: boolean;
  dropRef: React.RefObject<HTMLElement>;
  onDeliver: (denomId: string) => void;
}) {
  const gestureRef = useRef<Ghost | null>(null);
  const originRef = useRef({ x: 0, y: 0 });
  const [ghost, setGhost] = useState<Ghost | null>(null);

  const finish = useCallback(
    (clientX: number, clientY: number, deliver: boolean) => {
      const g = gestureRef.current;
      gestureRef.current = null;
      setGhost(null);
      if (!g || !deliver) return;

      if (!g.moved) {
        onDeliver(g.denomId); // a tap
        return;
      }
      const r = dropRef.current?.getBoundingClientRect();
      const overTray =
        !!r && clientX >= r.left && clientX <= r.right && clientY >= r.top && clientY <= r.bottom;
      if (overTray) onDeliver(g.denomId);
    },
    [dropRef, onDeliver]
  );

  /** Spread onto each till item. */
  const bind = useCallback(
    (denomId: string) => ({
      onPointerDown: (e: React.PointerEvent<HTMLElement>) => {
        if (!enabled || e.button !== 0) return;
        // Capture so move/up keep arriving here even once the finger has left
        // the button — without it a drag off the edge silently dies.
        e.currentTarget.setPointerCapture?.(e.pointerId);
        originRef.current = { x: e.clientX, y: e.clientY };
        gestureRef.current = { denomId, x: e.clientX, y: e.clientY, moved: false };
        setGhost(gestureRef.current);
      },
      onPointerMove: (e: React.PointerEvent<HTMLElement>) => {
        const g = gestureRef.current;
        if (!g) return;
        const dx = e.clientX - originRef.current.x;
        const dy = e.clientY - originRef.current.y;
        const moved = g.moved || Math.hypot(dx, dy) > SLOP;
        gestureRef.current = { ...g, x: e.clientX, y: e.clientY, moved };
        setGhost(gestureRef.current);
      },
      onPointerUp: (e: React.PointerEvent<HTMLElement>) => {
        finish(e.clientX, e.clientY, true);
      },
      onPointerCancel: (e: React.PointerEvent<HTMLElement>) => {
        finish(e.clientX, e.clientY, false);
      },
    }),
    [enabled, finish]
  );

  return { bind, ghost, activeId: ghost?.denomId ?? null };
}
