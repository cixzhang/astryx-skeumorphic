import type { Look } from './types.js';
/**
 * Draws the cards and banners inside `root`, each with the look that has the
 * name of the theme it is in. However many themes there are, they share one
 * WebGL canvas. `pageLook` says that the page itself is drawn, and so whatever is in
 * the page's own theme is too. Nested themes of one name must share a mode.
 */
export declare function mountNested(root: HTMLElement, looks: Readonly<Record<string, Look>>, pageLook: boolean): () => void;
