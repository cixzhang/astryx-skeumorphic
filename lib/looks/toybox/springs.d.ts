import type { Frame, Shape } from 'astryx-skeuomorphic/scene';
/** How far a key goes down, in CSS pixels, and where a latched one rests. */
export declare const TRAVEL = 5;
/**
 * Pushes the real elements down, so their words move with the drawing. It sets
 * `translate`, which no part it touches uses for itself.
 */
export declare function createSprings(): {
    update: (frame: Frame) => void;
    depth: ({ el }: Shape) => number;
    pop: (shape: Shape, goal: number, frame: Frame, damping?: number) => number;
    isMoving: () => boolean;
    dispose: () => void;
};
