import type { Part, Rgba, Shape } from './types.js';
/** Marks an element whose own paint is hidden because the canvas draws it. */
export declare const LIT = "data-skeu-lit";
/** The mark on a dialog, menu or toast itself, which keeps its CSS shadow. */
export declare const LAYER = "layer";
/** Holds an element's transitions off while it is read or marked. */
export declare const READING = "data-skeu-reading";
/**
 * For a look whose material shows by itself that a button is loading, with
 * `busy` and `rounds` or `simmer()` in a shader. The words stay, and the
 * spinner that would lie over them goes. Undrawn buttons keep the spinner.
 */
export declare const BUSY_CSS = "\n[data-skeu-lit=key].astryx-button[aria-busy=\"true\"] > :has(> .astryx-spinner) { visibility: hidden !important; }\n[data-skeu-lit=key].astryx-button[aria-busy=\"true\"] > [aria-hidden=\"true\"]:not(:has(> .astryx-spinner)) { color: inherit !important; opacity: 1 !important; animation: none !important; }\n";
/**
 * Add this to a look's extra parts to draw messages, as the sheet `field-status`.
 * One attached to its field is listed before it, so it lies under it.
 */
export declare const MESSAGE_PART: Part;
/** What a field or its message says is wrong or right, if anything. Fields in a group share the group's. */
export declare function statusOf({ el }: Pick<Shape, 'el'>): 'error' | 'warning' | 'success' | null;
export declare const LIT_CSS = "\n[data-skeu-lit] {\n  background-color: transparent !important;\n  background-image: none !important;\n}\n/* A drop zone keeps its dashes. A field with a status needs no coloured edge: its icon and message say so. */\n[data-skeu-lit]:not(.astryx-file-input[data-mode='dropzone'], [data-skeu-lit=layer], [data-skeu-lit=row]) { border-color: transparent !important; }\n[data-skeu-lit]:not(:focus-within:not(:is(.astryx-code-block, .astryx-card, .astryx-segmented-control, .astryx-switch, .astryx-slider-track)), [data-skeu-lit=layer], [data-skeu-lit=row]), [data-skeu-lit=key], [data-skeu-lit=knob], [data-skeu-lit=sheet] { box-shadow: none !important; }\n[data-skeu-lit=well]:focus-within:not(:is(.astryx-code-block, .astryx-card, .astryx-segmented-control, .astryx-switch, .astryx-slider-track)) { box-shadow: 0 0 0 3px color-mix(in oklab, var(--color-accent), transparent 45%) !important; }\n[data-skeu-lit=key], [data-skeu-lit=knob] { column-rule-color: var(--skeu-face, var(--skeu-key)) !important; }\n[data-skeu-lit=sheet][data-shape] { column-rule-color: var(--color-background-card) !important; }\n[data-skeu-lit][data-shape]:is([data-material=\"accent\"], [data-material=\"light\"]) { column-rule-color: var(--skeu-accent-face, var(--color-accent)) !important; }\n[data-skeu-lit=well] { column-rule-color: var(--skeu-well) !important; }\n[data-skeu-lit=well][data-checked] { column-rule-color: var(--color-accent) !important; }\n[data-skeu-lit].astryx-segmented-control::before, [data-skeu-lit].astryx-segmented-control::after {\n  background: none !important;\n  border-color: transparent !important;\n  box-shadow: none !important;\n  backdrop-filter: none !important;\n}\n/* Under a finger Core fades a switch's fill, press and lift on layers of their\n   own. They are above the canvas, so they would cover the drawn knob. */\n[data-skeu-lit]:is(.astryx-switch, .astryx-switch-thumb)::before, [data-skeu-lit]:is(.astryx-switch, .astryx-switch-thumb)::after {\n  background: none !important;\n  box-shadow: none !important;\n}\n/* Core tints a whole card under a finger, over the keys on it. The drawn card moves instead. */\n[data-skeu-lit]:is(.astryx-selectable-card, .astryx-clickable-card)::after { background: none !important; }\n/* Colours change at once. What moves keeps moving: a sheet may be on its way in. */\n[data-skeu-reading] { transition-property: transform, translate, scale, rotate, opacity, width, height, display, overlay !important; }\n[data-skeu-scene=layer] { isolation: isolate; }\n[data-skeu-region] { position: relative; }\n/* A sheet's body, and a head and foot in it, repeat the sheet's own colour over what is drawn on it. */\n.astryx-bottom-sheet[data-skeu-scene=layer] > div:not(.astryx-bottom-sheet-handle),\n.astryx-bottom-sheet[data-skeu-scene=layer] > div > div > div > div:is(:first-child, :last-child) { background-color: transparent; }\n";
/** Any CSS colour as numbers. The canvas is the only parser that knows them all. */
export declare function parseColor(text: string): Rgba;
/**
 * The scene's box as if it had not been scrolled: `root` may be the page's own
 * scroller, and the canvas then moves with what is inside it.
 */
export declare function readScene(root: HTMLElement): DOMRect;
/** One axis of a scroller. */
export interface Scrolled {
    /** How far it has scrolled, held to what it can: iOS reports more while it bounces. */
    at: number;
    /** How much of what it holds lies before and after what shows. */
    before: number;
    after: number;
}
/**
 * How far an element has scrolled, and how much it holds, without its canvas.
 * A canvas that reached past the rest would itself give the element more room to
 * scroll, and more again at every bounce. So every canvas in a scroller is sized
 * from this, and never from `scrollLeft` or `scrollHeight`.
 */
export declare function readScrolled(el: HTMLElement, canvas: HTMLCanvasElement): {
    x: Scrolled;
    y: Scrolled;
};
/** Whether a sticky element has anything to stick to: what holds it may not scroll at all. */
export declare const canStick: (el: Element) => boolean;
export type Tracker = ReturnType<typeof createTracker>;
/**
 * Follows the real components inside `root` and reports them as shapes.
 * `extraParts` are drawn as well as the usual ones. With `surface`, `root` is a
 * dialog, menu or toast, and is itself the first shape, a sheet of that name.
 */
export declare function createTracker(root: HTMLElement, extraParts?: readonly Part[], surface?: string): {
    scan: () => void;
    repaint: () => void;
    measure: (dt: number, reducesMotion: boolean) => {
        shapes: Shape[];
        isSettled: boolean;
    };
    cover: () => void;
    paintRows: (context: CanvasRenderingContext2D, dpr: number) => void;
    dispose: () => void;
    /** A selector for every part this draws. */
    parts: string;
    /** Whether the canvas shows where `el` is, or nearly: `tint` is the most that may lie over it. */
    reaches: (el: Element, memo: Map<Element, boolean>, tint?: number) => boolean;
    /** Scrollers with something to draw in them, straight on the ground. */
    regions: ReadonlySet<HTMLElement>;
    /** The shape of an element that is drawn. */
    shapeOf: (el: Element) => Shape | undefined;
};
