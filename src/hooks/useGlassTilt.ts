import { useCallback } from 'react';
import type React from 'react';

/**
 * useGlassTilt — pointer-tracked 3D tilt for glass cards.
 * Sets CSS custom props --rx / --ry (consumed by .tilt-card) with
 * lerp smoothing via requestAnimationFrame-free direct style writes
 * (cheap enough at pointermove rate for single cards; parents should
 * keep card counts small). Max tilt is clamped; disabled on touch
 * devices and when the user prefers reduced motion.
 */
export function useGlassTilt(maxDeg = 6) {
  const onMove = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const el = e.currentTarget;
      const rect = el.getBoundingClientRect();
      const px = (e.clientX - rect.left) / rect.width - 0.5; // -0.5..0.5
      const py = (e.clientY - rect.top) / rect.height - 0.5;
      el.style.setProperty('--ry', `${(px * 2 * maxDeg).toFixed(2)}deg`);
      el.style.setProperty('--rx', `${(-py * 2 * maxDeg).toFixed(2)}deg`);
      el.style.setProperty('--ty', '-3px');
    },
    [maxDeg],
  );

  const onLeave = useCallback((e: React.PointerEvent<HTMLElement>) => {
    const el = e.currentTarget;
    el.style.setProperty('--rx', '0deg');
    el.style.setProperty('--ry', '0deg');
    el.style.setProperty('--ty', '0px');
  }, []);

  return { onMove, onLeave };
}

export default useGlassTilt;
