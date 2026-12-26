'use client';

import {useEffect, useLayoutEffect, useRef, type ReactNode} from 'react';
import {mountScene} from './attach.js';
import type {Look} from './types.js';

export interface SkeuProps {
  /**
   * What the page is drawn with. Give it the look that goes with the theme, and
   * change both together. With none, the page shows its theme's CSS.
   */
  look?: Look | null;
  children: ReactNode;
}

/** Before the first paint, and quiet on a server. */
const useBeforePaint = typeof document === 'undefined' ? useEffect : useLayoutEffect;

/**
 * Draws the Astryx app shell inside it with WebGL. Everything in it stays as it
 * is, `AppShell` included, and a new look changes only the drawing: nothing
 * inside renders again or loses its state.
 */
export function Skeu({look, children}: SkeuProps) {
  const wrapper = useRef<HTMLDivElement>(null);
  useBeforePaint(() => {
    const root = wrapper.current;
    if (!root || !look) return;
    const mounted = new Map<HTMLElement, () => void>();
    // A shell can come late, or be replaced by another.
    const sync = () => {
      const mains = new Set(
        [...root.querySelectorAll<HTMLElement>('.astryx-app-shell .astryx-layout-content[role="main"]')]
          .filter(main => main.closest('[data-skeu]') === root),
      );
      for (const [main, dispose] of mounted) {
        if (mains.has(main)) continue;
        dispose();
        mounted.delete(main);
      }
      for (const main of mains) if (!mounted.has(main)) mounted.set(main, mountScene(main, look));
    };
    const changes = new MutationObserver(sync);
    changes.observe(root, {subtree: true, childList: true});
    sync();
    return () => {
      changes.disconnect();
      mounted.forEach(dispose => dispose());
    };
  }, [look]);
  // It has no box, so the shell is laid out as if this were not here.
  return <div ref={wrapper} data-skeu="" style={{display: 'contents'}}>{children}</div>;
}
