import type { Look, SkeuStatus } from './types.js';
/** Runs one material on one canvas. Returns the clean-up. */
export declare function createStage(root: HTMLElement, canvas: HTMLCanvasElement, { draw: material, extraParts, icons: iconShader }: Look, onStatus?: (status: SkeuStatus) => void): () => void;
