import type { Frame, Shape } from 'astryx-skeuomorphic/scene';
/** How fast a ripple runs, in pixels a second. The shaders use it too. */
export declare const RIPPLE_SPEED = 230;
/**
 * Bobs the real elements, so text and hit areas move with the drawing. It sets
 * `translate`, which no Astryx part it touches uses for itself.
 */
export declare function createFloat(): {
    update: (frame: Frame, dt: number) => void;
    wobble: (shape: Shape, taps: Frame["taps"], dt: number) => number;
    since: (shape: Shape) => number;
    dispose: () => void;
};
