import type { Frame } from './types.js';
export type Surroundings = Pick<Frame, 'isDark' | 'reducesMotion' | 'ground' | 'token'>;
/** Reads what a theme says about the place an element is in: its mode and colours. */
export declare function createReader(): {
    read(el: HTMLElement): Surroundings;
    /** For a change of theme or mode. */
    forget(): void;
};
