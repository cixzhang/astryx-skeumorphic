import type { Frame, Material, Part } from './types.js';
export interface LayersOptions {
    root: HTMLElement;
    material: Material;
    extraParts?: readonly Part[];
    /** The parts of a frame that are the same as the page's. */
    look: () => Pick<Frame, 'isDark' | 'reducesMotion' | 'ground' | 'token'>;
}
export type Layers = ReturnType<typeof createLayers>;
/**
 * Draws dialogs, menus, lists and toasts with the page's material. All open
 * layers share one WebGL canvas, laid side by side in it, and each is copied
 * into a plain canvas behind that layer's content. It is made ready while the
 * page is idle, so a layer is drawn in the first frame it shows.
 */
export declare function createLayers({ root, material, extraParts, look }: LayersOptions): {
    start(): void;
    stop: () => void;
    recolor(): void;
    dispose(): void;
};
