import { useEffect, useRef } from 'react';
import { prefersReducedMotion } from '../../hooks/useMediaQuery';

/**
 * Drives Home's cursor effects without re-rendering React: on every pointer
 * move it eases a few CSS variables on the Home section toward the cursor
 * (positions are relative to the stage, which covers the section).
 *
 *   --mx / --my   spotlight centre, in px relative to the stage (eases after the cursor)
 *   --rx / --ry   reticle centre (trails the cursor; snaps to the CTA on hover)
 *   --rw / --rh   reticle size (grows to frame the CTA)
 *   --px / --py   pointer position normalised to -1..1, for parallax
 *   --on          1 while the pointer is over the stage, else 0
 *
 * Pass enabled = false (touch devices) to skip it entirely.
 */
export function useHomePointer(snapSelector: string, enabled: boolean) {
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const stage = stageRef.current;
    if (!enabled || !stage) return;
    // Variables go on the section, so the photo layer and the logo/button layer both inherit them
    const root = (stage.closest('section') as HTMLElement | null) ?? stage;

    const reduce = prefersReducedMotion();
    const RETICLE = 56;
    const target = { x: 0, y: 0, w: RETICLE, h: RETICLE, px: 0, py: 0, sx: 0, sy: 0 };
    const cur = { ...target };
    let frame = 0;
    let running = false;

    const write = () => {
      const s = root.style;
      s.setProperty('--mx', `${cur.sx}px`);
      s.setProperty('--my', `${cur.sy}px`);
      s.setProperty('--rx', `${cur.x}px`);
      s.setProperty('--ry', `${cur.y}px`);
      s.setProperty('--rw', `${cur.w}px`);
      s.setProperty('--rh', `${cur.h}px`);
      s.setProperty('--px', cur.px.toFixed(3));
      s.setProperty('--py', cur.py.toFixed(3));
    };

    // Ease toward the target; stop the loop once everything has settled
    const tick = () => {
      const k = reduce ? 1 : 0.18;
      let moving = false;
      for (const key of ['x', 'y', 'w', 'h', 'px', 'py', 'sx', 'sy'] as const) {
        const d = target[key] - cur[key];
        cur[key] = Math.abs(d) < 0.05 ? target[key] : cur[key] + d * k;
        if (cur[key] !== target[key]) moving = true;
      }
      write();
      frame = moving ? requestAnimationFrame(tick) : 0;
      running = moving;
    };
    const kick = () => {
      if (!running) {
        running = true;
        frame = requestAnimationFrame(tick);
      }
    };

    const onMove = (e: PointerEvent) => {
      const rect = stage.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const inside = x >= 0 && y >= 0 && x <= rect.width && y <= rect.height;
      root.style.setProperty('--on', inside ? '1' : '0');
      if (!inside) return;

      target.x = target.sx = x;
      target.y = target.sy = y;
      target.w = RETICLE;
      target.h = RETICLE;
      target.px = reduce ? 0 : (x / rect.width) * 2 - 1;
      target.py = reduce ? 0 : (y / rect.height) * 2 - 1;

      // Magnetic: over the CTA, the reticle frames it instead of the cursor
      const snap = (e.target as Element | null)?.closest?.(snapSelector);
      if (snap) {
        const b = snap.getBoundingClientRect();
        target.x = b.left - rect.left + b.width / 2;
        target.y = b.top - rect.top + b.height / 2;
        target.w = b.width + 24;
        target.h = b.height + 24;
      }
      kick();
    };
    const onLeave = () => root.style.setProperty('--on', '0');

    // Start the spotlight on the band, before the first move
    const rect = stage.getBoundingClientRect();
    target.x = cur.x = target.sx = cur.sx = rect.width / 2;
    target.y = cur.y = target.sy = cur.sy = rect.height * 0.62;
    write();
    root.dataset.interactive = 'true'; // a data attribute: React rewrites className on re-render

    window.addEventListener('pointermove', onMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      delete root.dataset.interactive;
    };
  }, [snapSelector, enabled]);

  return stageRef;
}
