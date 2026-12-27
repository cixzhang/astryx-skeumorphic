import type { Look, SkeuStatus } from './types.js';
/**
 * A look's CSS, kept to its own theme: one look's fixes must not reach the parts of
 * a theme nested in it, or beside it. A look may name its own theme, which in here
 * is the scope: written out, it would only match inside it.
 */
export declare function themed(css: string, theme: string): string;
/**
 * Draws the parts inside `main` with WebGL, on a canvas it adds behind them.
 * Returns the clean-up, which leaves `main` as it was. `Skeu` calls this for
 * you; call it yourself for a page with no app shell.
 */
export declare function mountScene(main: HTMLElement, { draw, css, defs, extraParts, icons }: Look, onStatus?: (status: SkeuStatus) => void): () => void;
