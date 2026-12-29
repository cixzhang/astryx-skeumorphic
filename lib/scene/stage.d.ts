import type { Look, SkeuStatus } from './types.js';
/** Runs one material on one canvas. Returns the clean-up. */
export declare function createStage(root: HTMLElement, canvas: HTMLCanvasElement, { draw: material, extraParts, givesLight, icons: iconShader, pictures: pictureShader, letters: letterShader, followsTouch, hasLooseEdges }: Omit<Look, 'css' | 'defs'>, onStatus?: (status: SkeuStatus) => void): () => void;
