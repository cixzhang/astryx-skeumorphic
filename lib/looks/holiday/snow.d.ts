import type { Frame, Shape } from 'astryx-skeuomorphic/scene';
/**
 * A little snow on the first main button of a page, and on no other. A press
 * shakes it loose; it falls, and gathers again.
 */
export declare function createSnow(): {
    on: (shape: Shape) => number;
    crumbs: () => {
        x: number;
        y: number;
        radius: number;
        fade: number;
    }[];
    /** Returns true while any snow moves. */
    update(frame: Frame): boolean;
};
