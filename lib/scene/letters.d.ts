import { type Kit } from './kit.js';
import type { Frame, Shape } from './types.js';
/** Hides only the ink: the words are still there to press, find and read out. */
export declare const LETTERS_CSS = "[data-_skeu-lit][data-_skeu-moved], [data-_skeu-lit][data-_skeu-moved] * { -webkit-text-fill-color: transparent !important; text-shadow: none !important; }";
/**
 * Text is above the canvas, where no shader can reach it. So while something
 * moves over words, or bends them, they are painted here instead, for it to draw.
 */
export declare function createLetters({ gl, program, drawShape }: Kit): {
    texture: WebGLTexture;
    /** The control a selection slides in, and how far it has yet to go to its place there. Null for anything else, and while it is at rest. */
    slideOf(shape: Shape): {
        groove: Shape;
        off: number;
    } | null;
    /** Paints the words of a part, to be read from `texture`. False if there are none, or not all can be. */
    load(shape: Shape, dpr: number): boolean;
    /** Draws the words last loaded, as they are. */
    lay(frame: Frame, shape: Shape): void;
    /** Hides the real words of these parts, and hands every other its own back. */
    show: (moving: Set<HTMLElement>) => void;
    dispose: () => void;
};
/**
 * Draws the words of a segmented control while its selection slides over them, the
 * way its look says.
 */
export declare function createInscriber(kit: Kit, inscribe: string): {
    /** Call when everything else is drawn. */
    draw(frame: Frame): void;
    dispose: () => void;
};
export type Inscriber = ReturnType<typeof createInscriber>;
