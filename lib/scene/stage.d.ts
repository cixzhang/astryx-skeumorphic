import type { Material, Part, SkeuStatus } from './types.js';
/** Runs one material on one canvas. Returns the clean-up. */
export declare function createStage(root: HTMLElement, canvas: HTMLCanvasElement, material: Material, extraParts?: readonly Part[], onStatus?: (status: SkeuStatus) => void): () => void;
