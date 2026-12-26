import type { Frame } from 'astryx-skeuomorphic/scene';
interface Lamp {
    x: number;
    y: number;
    radius: number;
    tint: readonly number[];
    glow: number;
}
/** A string of small lamps hung far behind everything, breathing very slowly. */
export declare function createLights(): {
    update(frame: Frame): boolean;
    lamps(frame: Frame, root: Element): Lamp[];
};
export {};
