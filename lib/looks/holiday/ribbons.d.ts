import type { Frame, Shape } from 'astryx-skeuomorphic/scene';
export interface Tied {
    /** Middle and width of the band, in scene pixels. */
    x: number;
    width: number;
    seed: number;
    /** Where the bow's knot is, and how long a loop is. Null where words are in its way. */
    bow: {
        x: number;
        y: number;
        unit: number;
    } | null;
}
/**
 * Is there anything to read or press in this box, in window pixels? `itself` does not count, nor do
 * fills: they run on, unseen, past the groove that clips them.
 */
export declare function isTaken(root: Element, left: number, top: number, right: number, bottom: number, itself?: Element): boolean;
/**
 * Which parcels are tied, and how. The theme decides: it leaves a clear lane,
 * `--skeu-ribbon-lane`, down the end side of a card, and a ribbon lies in it.
 * A dialog keeps its lane with a margin on what is inside, and says so with
 * `--skeu-dialog-lane`. `--skeu-dialog-side` is how much of its foot is the side of the box.
 */
export declare function createRibbons(): {
    seed: (el: Element) => number;
    version: () => number;
    pictureOf: (x: number, y: number, unit: number) => readonly [number, number, number, number];
    /** How much of this shape's own height is the side of its box. */
    sideOf: (shape: Shape) => number;
    find: (shape: Shape) => Tied | null;
    update(frame: Frame): void;
};
