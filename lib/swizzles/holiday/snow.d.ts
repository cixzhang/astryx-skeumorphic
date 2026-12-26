import type { Frame, Shape } from 'astryx-skeuomorphic/scene';
/**
 * A pinch of snow on the few keys that matter most. A press shakes it loose;
 * it falls, and a little gathers again.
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
