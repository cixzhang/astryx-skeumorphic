import type { Frame, Shape } from 'astryx-skeuomorphic/scene';
/** How far a part is pressed out, and the dent a finger left in it. */
export interface Pressed {
    flat: number;
    /** From the part's centre, in CSS pixels. */
    x: number;
    y: number;
    dent: number;
}
export declare function createPresses(): {
    update: ({ shapes, taps, dt, reducesMotion }: Frame) => boolean;
    of: (shape: Shape) => Pressed;
};
