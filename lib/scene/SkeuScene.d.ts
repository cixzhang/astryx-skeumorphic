import { type CSSProperties, type ReactNode } from 'react';
import type { Material } from './types.js';
export interface SkeuSceneProps {
    /** What the page and its parts are made of. Keep it a module constant. */
    material: Material;
    /** Space inside the scene's edge. The ground is drawn behind it. */
    padding?: CSSProperties['padding'];
    children: ReactNode;
}
/**
 * Draws the Astryx parts inside it with WebGL, on one canvas behind them.
 * The components stay as they are: text, focus, layout and events are theirs.
 * With no WebGL2, or for a reader who asks for more contrast or forced
 * colours, it does nothing and the theme's CSS look shows.
 */
export declare function SkeuScene({ material, padding, children }: SkeuSceneProps): import("react").JSX.Element;
