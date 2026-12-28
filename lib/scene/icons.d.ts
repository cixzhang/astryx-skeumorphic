import type { Kit } from './kit.js';
import { type Tracker } from './tracker.js';
import type { Frame, Rgba, Shape } from './types.js';
export declare const ICONS_CSS = "[data-_skeu-icon] { clip-path: inset(50%) !important; }\n";
export interface Icon {
    key: string;
    /** Its middle, and the length of its longer side, in scene pixels. */
    x: number;
    y: number;
    size: number;
    /** From the scene to the icon as it was drawn, for one that is turned or mirrored. */
    turn: [number, number, number, number];
    ink: Rgba;
    tone: Rgba;
    opacity: number;
    /** What it is on. */
    shape: Shape | null;
    /** Where the scene it is in starts in the window. */
    left: number;
    top: number;
}
/** Follows the icons in a scene. The canvas stands in for each one it can draw. */
export declare function createIconTracker(root: HTMLElement, tracker: Tracker): {
    scan: () => void;
    measure: (dx?: number, dy?: number) => {
        icons: Icon[];
        hasChanged: boolean;
    };
    cover: () => void;
    dispose: () => void;
};
export type IconTracker = ReturnType<typeof createIconTracker>;
export type IconPass = ReturnType<typeof createIconPass>;
/** Draws icons on top of a finished frame, the way a look's shader says. */
export declare function createIconPass(kit: Kit, shader: string): {
    draw(frame: Frame, icons: readonly Icon[]): void;
};
