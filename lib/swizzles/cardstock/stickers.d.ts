import type { Frame, Kit } from 'astryx-skeuomorphic/scene';
/**
 * The few real things kept on the page: a strip of washi tape, a pressed
 * leaf, a twine bow, a brass clip, a wax seal. Each is modelled as a height
 * and a colour, lit by the page's own light and baked once into a texture.
 */
type Kind = 'tape' | 'leaf' | 'bow' | 'clip' | 'seal';
export declare const BY_TINT: Record<string, Kind>;
/** A steady number from a card's own heading, to vary cards without chance. */
export declare const firstWords: (el: HTMLElement) => number;
export declare function createStickers({ gl, program, target, bindScreen }: Kit): {
    draw: (frame: Frame) => void;
    dispose: () => void;
};
export {};
