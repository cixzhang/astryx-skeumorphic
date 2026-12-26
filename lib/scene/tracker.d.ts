import type { Part, Rgba, Shape } from './types.js';
/** Marks an element whose own paint is hidden because the canvas draws it. */
export declare const LIT = "data-skeu-lit";
/** The mark on a dialog, menu or toast itself, which keeps its CSS shadow. */
export declare const LAYER = "layer";
/**
 * Hides a part's own paint and nothing else: text, focus outlines and layout
 * stay as the theme made them. `column-rule-color` draws nothing here; it
 * carries the part's colour out of the theme, already resolved for the mode.
 */
export declare const LIT_CSS = "\n[data-skeu-lit] {\n  background-color: transparent !important;\n  background-image: none !important;\n}\n/* A drop zone keeps its dashes. */\n[data-skeu-lit]:not(.astryx-file-input[data-mode='dropzone'], [data-skeu-lit=layer], [data-skeu-lit=row]) { border-color: transparent !important; }\n[data-skeu-lit]:not(:focus-within, [data-skeu-lit=layer], [data-skeu-lit=row]), [data-skeu-lit=key], [data-skeu-lit=knob], [data-skeu-lit=sheet] { box-shadow: none !important; }\n[data-skeu-lit=well]:focus-within { box-shadow: 0 0 0 3px color-mix(in oklab, var(--color-accent), transparent 45%) !important; }\n[data-skeu-lit=key], [data-skeu-lit=knob] { column-rule-color: var(--skeu-face) !important; }\n[data-skeu-lit=well] { column-rule-color: var(--skeu-well) !important; }\n[data-skeu-lit=well][data-checked] { column-rule-color: var(--color-accent) !important; }\n[data-skeu-lit].astryx-segmented-control::before, [data-skeu-lit].astryx-segmented-control::after {\n  background: none !important;\n  border-color: transparent !important;\n  box-shadow: none !important;\n  backdrop-filter: none !important;\n}\n/* Under a finger Core fades a switch's fill, press and lift on layers of their\n   own. They are above the canvas, so they would cover the drawn knob. */\n[data-skeu-lit]:is(.astryx-switch, .astryx-switch-thumb)::before, [data-skeu-lit]:is(.astryx-switch, .astryx-switch-thumb)::after {\n  background: none !important;\n  box-shadow: none !important;\n}\n[data-skeu-reading] { transition: none !important; }\n[data-skeu-scene=layer] { isolation: isolate; }\n";
/** Any CSS colour as numbers. The canvas is the only parser that knows them all. */
export declare function parseColor(text: string): Rgba;
/**
 * The scene's box as if it had not been scrolled: `root` may be the page's own
 * scroller, and the canvas then moves with what is inside it.
 */
export declare function readScene(root: HTMLElement): DOMRect;
export type Tracker = ReturnType<typeof createTracker>;
/**
 * Follows the real components inside `root` and reports them as shapes.
 * `extraParts` are drawn as well as the usual ones. With `surface`, `root` is a
 * dialog, menu or toast, and is itself the first shape, a sheet of that name.
 */
export declare function createTracker(root: HTMLElement, extraParts?: readonly Part[], surface?: string): {
    scan: () => void;
    repaint: () => void;
    measure: (dt: number) => {
        shapes: Shape[];
        isSettled: boolean;
    };
    cover: () => void;
    paintRows: (context: CanvasRenderingContext2D, dpr: number) => void;
    dispose: () => void;
};
