import type { Stroke } from './types.js';
/** What a finger or a mouse drew over an element, from its top left corner. */
export interface Mark extends Stroke {
    el: HTMLElement;
}
/**
 * Follows every finger, and the mouse, over the elements that `find` names, and
 * tells of each line they draw. One that starts on an element stays with it.
 */
export declare function followStrokes(on: HTMLElement | Document, find: (target: Element) => HTMLElement | null, tell: (mark: Mark) => void, signal: AbortSignal): void;
