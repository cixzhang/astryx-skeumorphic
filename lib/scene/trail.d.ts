import type { Kit } from './kit.js';
import type { Frame } from './types.js';
/** Something that parts the material: a line that was drawn through it, or a point. */
export interface Touch {
    x0: number;
    y0: number;
    x1: number;
    y1: number;
    /** How far it parts, from 0 to 1. */
    amount: number;
    /** In scene pixels. */
    radius: number;
    /** What it adds to how well worn the place is. Worn places close more slowly. */
    wear: number;
}
/**
 * GLSL to read a trail. `trail(p)` at a scene position: x is how far it is
 * parted, yz which way it was last pushed, and w how worn the place is.
 */
export declare const TRAIL = "\nuniform sampler2D u_trail;\nuniform vec4 u_trailAt;\nvec4 trail(vec2 p) {\n  vec2 q = (p - u_trailAt.xy) / u_trailAt.zw;\n  if (u_trailAt.z <= 0. || any(lessThan(q, vec2(0.))) || any(greaterThan(q, vec2(1.)))) return vec4(0.);\n  return textureLod(u_trail, q, 0.);\n}\n";
/**
 * A page that remembers where it was touched. What is parted closes again, with
 * a ragged edge, and takes longer where it is parted often. It keeps the part of
 * the page near the window; what scrolls far away is forgotten. Without float
 * buffers, or under reduced motion, nothing is remembered.
 */
export declare function createTrail(kit: Kit): {
    /** Seconds since the last touch. */
    readonly quiet: number;
    /** Whether anything is still parted. */
    readonly isOpen: boolean;
    /** Moves on by `dt` seconds. It draws to a buffer of its own: bind yours after. */
    update(frame: Frame, dt: number, touches: readonly Touch[]): void;
    /** All of it closes at once, as when the scene it was drawn on is another. */
    forget(): void;
    /** Hands the trail to a program that has `TRAIL` in it. */
    lend(to: ReturnType<Kit["program"]>, unit: number): void;
};
