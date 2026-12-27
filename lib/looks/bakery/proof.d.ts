import type { Frame, Shape } from 'astryx-skeuomorphic/scene';
/** Where the dough is: 0 to 1, fallen to risen, and raw to baked. */
export interface Proof {
    risen: number;
    baked: number;
}
/** One round: it rises, then browns, rests, and makes way for the next. */
export declare function proofAt(at: number): Proof;
/** A button that is loading is dough. It keeps time with the spinner it hides. */
export declare function createProofs(): {
    update({ shapes, dt, reducesMotion }: Frame): void;
    of: ({ el }: Shape) => Proof | undefined;
    isMoving: () => boolean;
};
