import type { Material, Part } from './types.js';
export interface SceneOptions {
    /** CSS that belongs to the drawn look, such as fixes to parts beside it. */
    css?: string;
    /** Markup the CSS points at, such as an SVG filter. */
    defs?: string;
    /** Parts to draw besides the usual ones. */
    extraParts?: readonly Part[];
}
/**
 * Draws the parts inside `main` with WebGL, on a canvas it adds behind them.
 * Returns the clean-up. This is all a theme needs from the system: to be
 * called with an app shell's main area, once React has it on the page.
 */
export declare function mountScene(main: HTMLElement, material: Material, { css, defs, extraParts }?: SceneOptions): () => void;
/**
 * Stands in for that call until Astryx makes it: watches for app shells in
 * the named theme and mounts the scene in each. `Theme` marks `<html>` from an
 * effect, so nothing is touched before React has hydrated.
 */
export declare function drawTheme(name: string, material: Material, options?: SceneOptions): void;
