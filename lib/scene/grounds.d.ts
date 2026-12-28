import type { Rgba } from './types.js';
export declare const GROUNDS_CSS = "[data-_skeu-clear] { background-color: transparent !important; }\n";
/**
 * Finds what an app paints as page: its own frame, panes and bars in one of the
 * theme's page colours, with square corners. They would hide the canvas, and
 * all that is on them would keep its CSS look. An app marks a page of any other
 * colour with `data-skeu-shape="page"`. What the page scrolls under stays solid.
 */
export declare function createGrounds(root: HTMLElement, parts: string, token: (name: string) => Rgba): {
    scan: () => boolean;
    dispose: () => void;
};
