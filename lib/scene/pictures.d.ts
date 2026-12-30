import type { Kit } from './kit.js';
import { type Tracker } from './tracker.js';
import type { Frame, Rgba, Shape } from './types.js';
/** On a shape that the canvas stands in for. It can still be pointed at. */
export declare const DRAWN = "data-_skeu-mark";
export declare const PICTURES_CSS = "[data-_skeu-mark] { transition: none !important; }\n[data-_skeu-mark=''] { opacity: 0 !important; }\n[data-_skeu-mark=area] { background-color: transparent !important; }\n[data-_skeu-mark=ask] {\n  column-rule-color: var(--color-accent) !important;\n  outline-color: var(--color-success) !important;\n  text-decoration-color: var(--color-warning) !important;\n  text-emphasis-color: var(--color-error) !important;\n  caret-color: var(--color-background-surface) !important;\n  -webkit-text-stroke-color: var(--color-background-popover) !important;\n}\n";
type Box = readonly [x: number, y: number, width: number, height: number];
/** `reach` is a bar's whole column, as a chart's tooltip has it, and all of the plot for a line. `focus` is how far across the point is that the chart shows as being read. */
interface Touch {
    reach: Box;
    isAcross: boolean;
    focus: number | null;
}
/** One thing to draw, in scene pixels. */
export interface Piece {
    /** `solid` is made of the theme's material, `plain` is paint, `track` is a groove for a bar, and `wash` is the see-through fill under a line in a chart. */
    look: 'solid' | 'plain' | 'track' | 'wash';
    /** Its outline, for one that is not a plain box. */
    key: string;
    box: Box;
    radii: readonly [number, number, number, number];
    /** Half as thick as it is: of a line's width, or of the shorter side of an area. */
    thick: number;
    isArea: boolean;
    ink: Rgba;
    opacity: number;
    /** Its own share of that, before anything round it fades. */
    faint: number;
    clip: {
        box: Box;
        radii: readonly [number, number, number, number];
    } | null;
    shape: Shape | null;
    under?: Rgba | null;
    /** Its colour is one of the theme's that say something, such as an error. */
    isSignal?: boolean;
    /** Words lie on it, so its face keeps the colour they were chosen for. */
    hasText?: boolean;
    /** For a mark in a chart: where a pointer touches it, and which way its bars stand. */
    chart?: Touch | null;
    left: number;
    top: number;
}
export declare const meet: ([ax, ay, aw, ah]: Box, [bx, by, bw, bh]: Box) => Box;
/** What a chart lays over its plot to follow the pointer. An illustration has none, and does not answer to one. */
export declare const plotOf: (svg: SVGSVGElement) => Element | undefined;
/**
 * Follows the drawings in a scene: charts, illustrations and bars. Each shape in
 * one is drawn as a piece of the theme's material, in its own colour. What the
 * canvas cannot draw stays as it is. As that lies above the canvas, so does
 * whatever is laid over it.
 */
export declare function createPictureTracker(root: HTMLElement, tracker: Tracker): {
    scan: () => void;
    measure: (dx?: number, dy?: number) => {
        pieces: Piece[];
        hasChanged: boolean;
        isSettled: boolean;
    };
    cover: () => void;
    dispose: () => void;
};
export type PictureTracker = ReturnType<typeof createPictureTracker>;
export type PicturePass = ReturnType<typeof createPicturePass>;
/** Draws charts and illustrations on top of a finished frame, the way a look's shader says. */
export declare function createPicturePass(kit: Kit, shader: string): {
    /** Takes in what touches the charts. Answers whether one of them has to be drawn again, and whether there is more to come. */
    feel(pointer: Frame["pointer"], pressed: Frame["taps"], pieces: readonly Piece[], dt: number, isStill: boolean): {
        isTouched: boolean;
        isMoving: boolean;
    };
    draw(frame: Frame, pieces: readonly Piece[]): void;
};
export {};
