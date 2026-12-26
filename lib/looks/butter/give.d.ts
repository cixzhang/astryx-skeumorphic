import type { Frame, Shape } from 'astryx-skeuomorphic/scene';
/** How far a pat, and a slab, can be pushed down, in CSS pixels. */
export declare const GIVE = 2;
interface Press {
    /** Pixels down. */
    at: number;
    /** How deep the thumbprint is, from 0 to 1. */
    dent: number;
    /** How far the butter has melted round it, from 0 to 1. A tap melts a little. */
    melt: number;
    /** How far the paper is gathered, from 0 to 1. The last thing to go. */
    crease: number;
    /** Where the thumb went in, from the middle. */
    x: number;
    y: number;
    /** Pixels its element is moved by now. */
    shown: number;
}
/**
 * Butter goes in under a thumb at once, and never springs: it eases back, and
 * the print closes last. This sets `translate` on the real elements, which
 * moves the words with the drawing.
 */
export declare function createGive(): {
    update: (frame: Frame) => void;
    of: ({ el }: Shape) => Press | {
        at: number;
        dent: number;
        melt: number;
        crease: number;
        x: number;
        y: number;
    };
    isMoving: () => boolean;
    dispose: () => void;
};
export {};
