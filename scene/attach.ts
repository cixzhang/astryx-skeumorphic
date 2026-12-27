import {ICONS_CSS} from './icons.js';
import {createStage} from './stage.js';
import {LIT_CSS} from './tracker.js';
import type {Look, SkeuStatus} from './types.js';

/** Core cuts the main area off where its content ends; the ground runs on. */
const MAIN_CSS = `
[data-skeu-scene=''] { position: relative; isolation: isolate; }
.astryx-layout[data-height='auto'] .astryx-layout-content[data-skeu-scene=''] { overflow: visible !important; }
`;

/**
 * Draws the parts inside `main` with WebGL, on a canvas it adds behind them.
 * Returns the clean-up, which leaves `main` as it was. `Skeu` calls this for
 * you; call it yourself for a page with no app shell.
 */
export function mountScene(
  main: HTMLElement,
  {draw, css = '', defs = '', extraParts, icons}: Look,
  onStatus?: (status: SkeuStatus) => void,
) {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:absolute;left:0;top:0;z-index:-1;pointer-events:none;display:none';
  const style = document.createElement('style');
  style.textContent = LIT_CSS + ICONS_CSS + MAIN_CSS + css;
  document.head.append(style);
  const holder = document.createElement('div');
  holder.innerHTML = defs;
  const added = [...holder.children, canvas];
  main.setAttribute('data-skeu-scene', '');
  // Last, so React's own children keep their places.
  main.append(...added);
  const stop = createStage(main, canvas, {draw, extraParts, icons}, onStatus);
  return () => {
    stop();
    [style, ...added].forEach(el => el.remove());
    main.removeAttribute('data-skeu-scene');
  };
}
