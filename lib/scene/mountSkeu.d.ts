import type { Look, SkeuStatus } from './types.js';
export interface SkeuOptions {
    /**
     * What the page is drawn with. Give it the look that goes with the theme, and
     * change both together. With none, the page shows its theme's CSS.
     */
    look?: Look | null;
    /**
     * Looks for themes nested inside, each under its theme's name, such as
     * `{neon, pottery}`. They draw the cards and banners of those themes, all on
     * one more WebGL canvas. Nested themes of one name must share a mode.
     */
    looks?: Readonly<Record<string, Look>>;
    /** Told when the page is drawn, or why it is not, and again when that changes. */
    onStatus?: (status: SkeuStatus) => void;
}
/** Draws the app in `root`, which is marked with `data-skeu`. Returns the clean-up. */
export declare function mountApp(root: HTMLElement, look: Look, onStatus?: (status: SkeuStatus) => void): () => void;
/**
 * Does what `Skeu` does, for an app that loads it later or has no place for a
 * wrapper. `root` is any element around the app, such as the one it is rendered
 * into. Call it once the theme is on the page. Returns the clean-up, which leaves
 * the page as it was: call that first to change the look.
 */
export declare function mountSkeu(root: HTMLElement, { look, looks, onStatus }: SkeuOptions): () => void;
