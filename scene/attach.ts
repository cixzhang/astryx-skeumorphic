import {createStage} from './stage.js';
import {LIT_CSS} from './tracker.js';
import type {Material, Part} from './types.js';

export interface SceneOptions {
  /** CSS that belongs to the drawn look, such as fixes to parts beside it. */
  css?: string;
  /** Markup the CSS points at, such as an SVG filter. */
  defs?: string;
  /** Parts to draw besides the usual ones. */
  extraParts?: readonly Part[];
}

/** Core cuts the main area off where its content ends; the ground runs on. */
const MAIN_CSS = `
[data-skeu-scene=''] { position: relative; isolation: isolate; }
.astryx-layout[data-height='auto'] .astryx-layout-content[data-skeu-scene] { overflow: visible !important; }
`;

/** The scene in each main area. There is never more than one. */
const scenes = new WeakMap<HTMLElement, () => void>();

/**
 * Draws the parts inside `main` with WebGL, on a canvas it adds behind them.
 * Returns the clean-up. This is all a theme needs from the system: to be
 * called with an app shell's main area, once React has it on the page.
 */
export function mountScene(main: HTMLElement, material: Material, {css = '', defs = '', extraParts}: SceneOptions = {}) {
  // When themes change, the new one may arrive before the old one has left.
  scenes.get(main)?.();
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:absolute;left:0;top:0;z-index:-1;pointer-events:none;display:none';
  const style = document.createElement('style');
  style.textContent = LIT_CSS + MAIN_CSS + css;
  document.head.append(style);
  const holder = document.createElement('div');
  holder.innerHTML = defs;
  const added = [canvas, style, ...holder.children];
  document.body.append(...holder.children);
  main.setAttribute('data-skeu-scene', '');
  // Last, so React's own children keep their places.
  main.append(canvas);
  const stop = createStage(main, canvas, material, extraParts);
  const dispose = () => {
    if (scenes.get(main) !== dispose) return;
    scenes.delete(main);
    stop();
    added.forEach(el => el.remove());
    main.removeAttribute('data-skeu-scene');
  };
  scenes.set(main, dispose);
  return dispose;
}

/**
 * Stands in for that call until Astryx makes it: watches for app shells in
 * the named theme and mounts the scene in each. `Theme` marks `<html>` from an
 * effect, so nothing is touched before React has hydrated.
 */
export function drawTheme(name: string, material: Material, options?: SceneOptions) {
  if (typeof document === 'undefined') return;
  const mounted = new Map<HTMLElement, () => void>();
  let isQueued = false;
  const sync = () => {
    isQueued = false;
    const isLive = document.documentElement.hasAttribute('data-astryx-theme');
    const wanted = new Set(
      isLive
        ? [...document.querySelectorAll<HTMLElement>('.astryx-app-shell .astryx-layout-content[role="main"]')]
            .filter(main => main.closest('[data-astryx-theme]')?.getAttribute('data-astryx-theme') === name)
        : [],
    );
    for (const [main, dispose] of mounted) {
      if (wanted.has(main)) continue;
      dispose();
      mounted.delete(main);
    }
    for (const main of wanted) if (!mounted.has(main)) mounted.set(main, mountScene(main, material, options));
  };
  new MutationObserver(() => {
    if (isQueued) return;
    isQueued = true;
    queueMicrotask(sync);
  }).observe(document.documentElement, {subtree: true, childList: true, attributes: true, attributeFilter: ['data-astryx-theme']});
  sync();
}
