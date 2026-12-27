import type { Part, Rgba, Shape } from './types.js';
/** Marks an element whose own paint is hidden because the canvas draws it. */
export declare const LIT = "data-skeu-lit";
/** The mark on a dialog, menu or toast itself, which keeps its CSS shadow. */
export declare const LAYER = "layer";
/**
 * For a look whose material shows by itself that a button is loading, with
 * `busy` and `rounds` or `simmer()` in a shader. The words stay, and the
 * spinner that would lie over them goes. Undrawn buttons keep the spinner.
 */
export declare const BUSY_CSS = "\n[data-skeu-lit=key].astryx-button[aria-busy=\"true\"] > :has(> .astryx-spinner) { visibility: hidden !important; }\n[data-skeu-lit=key].astryx-button[aria-busy=\"true\"] > [aria-hidden=\"true\"]:not(:has(> .astryx-spinner)) { color: inherit !important; opacity: 1 !important; animation: none !important; }\n";
export declare const LIT_CSS = "\n[data-skeu-lit] {\n  background-color: transparent !important;\n  background-image: none !important;\n}\n/* A drop zone keeps its dashes. */\n/* An edge that says a field is wrong or right stays as well. */\n[data-skeu-lit]:not(.astryx-file-input[data-mode='dropzone'], [data-skeu-lit=well][data-status], [data-skeu-lit=layer], [data-skeu-lit=row]) { border-color: transparent !important; }\n[data-skeu-lit]:not(:focus-within:not(.astryx-code-block), [data-skeu-lit=layer], [data-skeu-lit=row]), [data-skeu-lit=key], [data-skeu-lit=knob], [data-skeu-lit=sheet] { box-shadow: none !important; }\n[data-skeu-lit=well]:focus-within:not(.astryx-code-block) { box-shadow: 0 0 0 3px color-mix(in oklab, var(--color-accent), transparent 45%) !important; }\n[data-skeu-lit=key], [data-skeu-lit=knob] { column-rule-color: var(--skeu-face) !important; }\n[data-skeu-lit=well] { column-rule-color: var(--skeu-well) !important; }\n[data-skeu-lit=well][data-checked] { column-rule-color: var(--color-accent) !important; }\n[data-skeu-lit].astryx-segmented-control::before, [data-skeu-lit].astryx-segmented-control::after {\n  background: none !important;\n  border-color: transparent !important;\n  box-shadow: none !important;\n  backdrop-filter: none !important;\n}\n/* Its field is see-through now, so what of it lies under the field goes. */\n[data-skeu-tucked] {\n  --skeu-below: calc(var(--skeu-tuck) - var(--skeu-tuck-radius));\n  mask:\n    linear-gradient(#000 0 0) 0 var(--skeu-tuck) / 100% calc(100% - var(--skeu-tuck)) no-repeat,\n    radial-gradient(circle at 100% 0, #0000 var(--skeu-tuck-radius), #000 calc(var(--skeu-tuck-radius) + 0.5px)) 0 var(--skeu-below) / var(--skeu-tuck-radius) var(--skeu-tuck-radius) no-repeat,\n    radial-gradient(circle at 0 0, #0000 var(--skeu-tuck-radius), #000 calc(var(--skeu-tuck-radius) + 0.5px)) 100% var(--skeu-below) / var(--skeu-tuck-radius) var(--skeu-tuck-radius) no-repeat;\n}\n/* Under a finger Core fades a switch's fill, press and lift on layers of their\n   own. They are above the canvas, so they would cover the drawn knob. */\n[data-skeu-lit]:is(.astryx-switch, .astryx-switch-thumb)::before, [data-skeu-lit]:is(.astryx-switch, .astryx-switch-thumb)::after {\n  background: none !important;\n  box-shadow: none !important;\n}\n/* Core tints a whole card under a finger, over the keys on it. The drawn card moves instead. */\n[data-skeu-lit]:is(.astryx-selectable-card, .astryx-clickable-card)::after { background: none !important; }\n[data-skeu-reading] { transition: none !important; }\n[data-skeu-scene=layer] { isolation: isolate; }\n[data-skeu-region] { position: relative; }\n";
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
    /** Whether the canvas shows where `el` is, or nearly: `tint` is the most that may lie over it. */
    reaches: (el: Element, memo: Map<Element, boolean>, tint?: number) => boolean;
    /** Scrollers with something to draw in them, straight on the ground. */
    regions: ReadonlySet<HTMLElement>;
    /** The shape of an element that is drawn. */
    shapeOf: (el: Element) => Shape | undefined;
};
