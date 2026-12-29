import {GROUNDS_CSS} from './grounds.js';
import {ICONS_CSS} from './icons.js';
import {LETTERS_CSS} from './letters.js';
import {PICTURES_CSS} from './pictures.js';
import {createStage} from './stage.js';
import {LIT_CSS} from './tracker.js';
import type {Look, SkeuStatus} from './types.js';

/** Core cuts the main area off where its content ends; the ground runs on. */
const MAIN_CSS = `
[data-_skeu-scene=''] { isolation: isolate; }
:where([data-_skeu-scene='']) { position: relative; }
.astryx-layout[data-height='auto'] .astryx-layout-content[data-_skeu-scene=''] { overflow: visible !important; }
`;

/**
 * A look's CSS, kept to its own theme: one look's fixes must not reach the parts of
 * a theme nested in it, or beside it. A look may name its own theme, which in here
 * is the scope: written out, it would only match inside it.
 */
export function themed(css: string, theme: string) {
  const own = `[data-astryx-theme="${CSS.escape(theme)}"]`;
  return `@scope (${own}) to ([data-astryx-theme]:not(${own})) { ${css.replaceAll(own, ':scope')} }\n`;
}

/**
 * Draws the parts inside `main` with WebGL, on a canvas it adds behind them.
 * Returns the clean-up, which leaves `main` as it was. `Skeu` calls this for
 * you.
 */
export function mountScene(
  main: HTMLElement,
  {css = '', defs = '', ...look}: Look,
  onStatus?: (status: SkeuStatus) => void,
) {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:absolute;left:0;top:0;z-index:-1;pointer-events:none;display:none';
  const style = document.createElement('style');
  const theme = main.closest('[data-astryx-theme]')?.getAttribute('data-astryx-theme');
  style.textContent = LIT_CSS + ICONS_CSS + PICTURES_CSS + LETTERS_CSS + GROUNDS_CSS + MAIN_CSS + (theme ? themed(css, theme) : css);
  document.head.append(style);
  const holder = document.createElement('div');
  holder.innerHTML = defs;
  const added = [...holder.children, canvas];
  main.setAttribute('data-_skeu-scene', '');
  // Last, so React's own children keep their places.
  main.append(...added);
  const stop = createStage(main, canvas, look, onStatus);
  return () => {
    stop();
    [style, ...added].forEach(el => el.remove());
    main.removeAttribute('data-_skeu-scene');
  };
}
