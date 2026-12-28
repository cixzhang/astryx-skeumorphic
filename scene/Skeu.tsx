'use client';

import {useEffect, useLayoutEffect, useRef, type ReactNode} from 'react';
import {mountScene} from './attach.js';
import {mountNested} from './nested.js';
import type {Look, SkeuStatus} from './types.js';

export interface SkeuProps {
  /**
   * What the page is drawn with. Give it the look that goes with the theme, and
   * change both together. With none, the page shows its theme's CSS.
   */
  look?: Look | null;
  /**
   * Looks for themes nested inside, each under its theme's name, such as
   * `{neon, pottery}`. They draw the cards and banners of those themes, all on
   * one more WebGL canvas. Nested themes of one name must share a mode. Keep the
   * object the same from render to render.
   */
  looks?: Readonly<Record<string, Look>>;
  /** Told when the page is drawn, or why it is not, and again when that changes. */
  onStatus?: (status: SkeuStatus) => void;
  children: ReactNode;
}

const MAIN = '.astryx-app-shell .astryx-layout-content[role="main"]';

/** An app with no shell is what it renders at its top: of several elements, the biggest. */
function findApp(root: HTMLElement): HTMLElement[] {
  const tops: HTMLElement[] = [];
  const collect = (el: Element) => {
    for (const child of el.children) {
      if (!(child instanceof HTMLElement) || child.matches('dialog,[popover],[data-skeu],script,style')) continue;
      // It has no box to draw in, but what is in it may.
      if (getComputedStyle(child).display === 'contents') collect(child);
      else tops.push(child);
    }
  };
  collect(root);
  const area = (el: HTMLElement) => el.offsetWidth * el.offsetHeight;
  return tops.sort((a, b) => area(b) - area(a)).slice(0, 1);
}

/** Before the first paint, and quiet on a server. */
const useBeforePaint = typeof document === 'undefined' ? useEffect : useLayoutEffect;

/**
 * Draws the app inside it with WebGL: the main area of its `AppShell`, or all
 * of an app that has none. Everything in it stays as it is, and a new look
 * changes only the drawing: nothing inside renders again or loses its state.
 */
export function Skeu({look, looks, onStatus, children}: SkeuProps) {
  const report = useRef(onStatus);
  useBeforePaint(() => {
    report.current = onStatus;
  });
  const wrapper = useRef<HTMLDivElement>(null);
  useBeforePaint(() => {
    const root = wrapper.current;
    if (!root || !look) return;
    const mounted = new Map<HTMLElement, () => void>();
    // A shell can come late, or be replaced by another.
    const sync = () => {
      const shells = [...root.querySelectorAll<HTMLElement>(MAIN)]
        // One inside another is part of what that one draws.
        .filter(main => main.closest('[data-skeu]') === root && !main.parentElement!.closest(MAIN));
      const mains = new Set(shells.length ? shells : findApp(root));
      for (const [main, dispose] of mounted) {
        if (mains.has(main)) continue;
        dispose();
        mounted.delete(main);
      }
      for (const main of mains) if (!mounted.has(main)) mounted.set(main, mountScene(main, look, status => report.current?.(status)));
    };
    const changes = new MutationObserver(sync);
    changes.observe(root, {subtree: true, childList: true});
    sync();
    return () => {
      changes.disconnect();
      mounted.forEach(dispose => dispose());
    };
  }, [look]);
  useBeforePaint(() => {
    if (wrapper.current && looks) return mountNested(wrapper.current, looks, !!look);
  }, [looks, !look]);
  // It has no box, so the shell is laid out as if this were not here.
  return <div ref={wrapper} data-skeu="" style={{display: 'contents'}}>{children}</div>;
}
