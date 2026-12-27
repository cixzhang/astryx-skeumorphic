import type { Look, SkeuStatus } from './types.js';
/**
 * Draws the parts inside `main` with WebGL, on a canvas it adds behind them.
 * Returns the clean-up, which leaves `main` as it was. `Skeu` calls this for
 * you; call it yourself for a page with no app shell.
 */
export declare function mountScene(main: HTMLElement, { draw, css, defs, extraParts, icons }: Look, onStatus?: (status: SkeuStatus) => void): () => void;
