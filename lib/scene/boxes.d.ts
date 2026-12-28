/** What an app's own box was found to be: `card` or `inset`. */
export declare const BOX = "data-_skeu-box";
/** Hands out a theme's colours as this element has them, resolved for its mode, in properties that show nothing. */
export declare const BOXES_CSS = "[data-_skeu-ask] {\n  column-rule-color: var(--color-background-card) !important;\n  text-decoration-color: var(--color-background-surface) !important;\n  outline-color: var(--color-background-muted) !important;\n}\n";
/** Astryx parts that hold what an app puts in them. A box in any other is Astryx's own. */
export declare const HOLDS: string[];
export declare const isAstryx: (el: Element) => boolean;
/**
 * Whether it lies over something beside it. The canvas is under both, so a
 * drawn box would let that show through, unless `isDrawn` says it is in there too.
 */
export declare function liesOver(el: HTMLElement, root: HTMLElement, isDrawn?: (other: Element) => boolean): boolean;
/**
 * How far in from its edges the nearest thing in a card lies, in CSS pixels, so
 * a material knows how wide a rim may be. What only wraps other things and has
 * no paint of its own does not count.
 */
export declare function readRoom(card: HTMLElement): number;
/**
 * Finds the cards an app has made itself: rounded boxes in the theme's own card
 * colour, and in its muted one, which are cut into the page. A box in another
 * colour, or one that this gets wrong, says so with `data-skeu-shape`.
 */
export declare function createBoxes(root: HTMLElement): {
    scan: () => void;
    dispose: () => void;
};
