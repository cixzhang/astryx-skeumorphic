import type { Surroundings } from './reader.js';
import type { Material, Part } from './types.js';
/** The name `find` gives a scroller in the page, which has the page's ground and no edge of its own. */
export declare const REGION = "region";
/** One look, and the elements to draw with it. */
export interface Source {
    material: Material;
    extraParts?: readonly Part[];
    givesLight?: boolean;
    /** The look's shader for icons. */
    icons?: string;
    /** And for charts and illustrations. */
    pictures?: string;
    /** And for words a selection slides over. */
    letters?: string;
    /** The elements that show now, each with the name its own shape gets. */
    find: () => (readonly [el: HTMLElement, target: string])[];
    /** What a frame takes from the theme round an element. */
    look: (el: HTMLElement) => Surroundings;
    /** Told that the theme or mode round its elements changed. */
    forget?: () => void;
    /**
     * They are part of the page and there from the start, not opened by someone.
     * Their look is made ready when the page is idle, and until then CSS shows.
     */
    isInPage?: boolean;
    /** Its light keeps its place in the window, so scrolling changes how it looks. */
    followsScroll?: boolean;
    /** It is changed by what is drawn over its layers. */
    followsTouch?: boolean;
    /** It may leave corners clear. */
    hasLooseEdges?: boolean;
}
/** The dialogs, menus and toasts that belong to the theme `root` is in. */
export declare function findOpened(root: HTMLElement): (readonly [HTMLElement, "dialog" | "drawer" | "popover" | "toast"])[];
export type Layers = ReturnType<typeof createLayers>;
/**
 * Draws elements that cannot be on the page's canvas: dialogs, menus and toasts,
 * which are above it, and cards in a theme of their own. All share one hidden
 * WebGL canvas, whatever their looks. Each look in turn draws its elements side
 * by side there, and each is copied to a plain canvas behind that element's
 * content. A look is made ready while the page is idle.
 */
export declare function createLayers(sources: readonly Source[]): {
    start(): void;
    /** Looks through every element again: what one lies on has changed. */
    rescan(): void;
    stop: () => void;
    /** Looks again at what there is to draw. */
    follow: () => void;
    recolor(): void;
    dispose(): void;
};
