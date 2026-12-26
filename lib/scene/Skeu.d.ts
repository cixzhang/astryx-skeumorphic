import { type ReactNode } from 'react';
import type { Look } from './types.js';
export interface SkeuProps {
    /**
     * What the page is drawn with. Give it the look that goes with the theme, and
     * change both together. With none, the page shows its theme's CSS.
     */
    look?: Look | null;
    children: ReactNode;
}
/**
 * Draws the Astryx app shell inside it with WebGL. Everything in it stays as it
 * is, `AppShell` included, and a new look changes only the drawing: nothing
 * inside renders again or loses its state.
 */
export declare function Skeu({ look, children }: SkeuProps): import("react").JSX.Element;
