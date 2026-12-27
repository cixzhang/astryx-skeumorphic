import type { Frame, Shape } from 'astryx-skeuomorphic/scene';
/** How far a bun can be pushed down, in CSS pixels. */
export declare const SQUASH = 4;
export declare const isOven: ({ el, target }: Shape) => boolean;
export declare const isBoardKey: ({ el }: Shape) => boolean;
/**
 * Bread gives at once under a finger, and takes its time coming back. The
 * springs of the other parts answer faster, so these are its own. They set `translate`
 * on the real elements, which moves the words with the drawing.
 */
export declare function createRise(): {
    update: (frame: Frame) => void;
    /** How far down it is now. Below zero as it springs up past its rest. */
    depth: ({ el }: Shape) => number;
    crease: ({ el }: Shape) => number;
    dent: ({ el }: Shape) => [number, number];
    isMoving: () => boolean;
    dispose: () => void;
};
