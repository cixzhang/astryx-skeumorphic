import type { Box, Frame } from './types.js';
/** Finds the words and charts that lie straight on the page's ground. Those on a drawn part are left out. */
export declare function createWords(root: HTMLElement): ({ shapes, sceneWidth, sceneHeight }: Pick<Frame, "shapes" | "sceneWidth" | "sceneHeight">) => readonly Box[];
