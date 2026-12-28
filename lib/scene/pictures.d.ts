import type { Kit } from './kit.js';
import { type Tracker } from './tracker.js';
import type { Frame, Rgba, Shape } from './types.js';
export declare const PICTURES_CSS = "[data-_skeu-mark] { transition: none !important; }\n[data-_skeu-mark=''] { opacity: 0 !important; }\n[data-_skeu-mark=track] { background: none !important; }\n";
type Box = readonly [x: number, y: number, width: number, height: number];
/** One thing to draw, in scene pixels. */
export interface Piece {
    /** `solid` is made of the theme's material, `plain` is paint, and `track` is a groove for a bar. */
    look: 'solid' | 'plain' | 'track';
    /** Its outline, for one that is not a plain box. */
    key: string;
    box: Box;
    radii: readonly [number, number, number, number];
    /** Half as thick as it is: of a line's width, or of the shorter side of an area. */
    thick: number;
    isArea: boolean;
    ink: Rgba;
    opacity: number;
    clip: {
        box: Box;
        radii: readonly [number, number, number, number];
    } | null;
    shape: Shape | null;
    under?: Rgba | null;
    left: number;
    top: number;
}
export declare const meet: ([ax, ay, aw, ah]: Box, [bx, by, bw, bh]: Box) => Box;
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
    draw(frame: Frame, pieces: readonly Piece[]): void;
};
export {};
