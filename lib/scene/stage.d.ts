import type { Material, Part } from './types.js';
/** Runs one material on one canvas. Returns the clean-up. */
export declare function createStage(root: HTMLElement, canvas: HTMLCanvasElement, material: Material, extraParts?: readonly Part[]): () => void;
