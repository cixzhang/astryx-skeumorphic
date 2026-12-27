import type { Shape } from './types.js';
/** How much of a step's bar is full, from 0 to 1, while Core animates it. A look that draws it hides Core's own. */
export declare function stepFill({ el }: Pick<Shape, 'el'>): number;
/**
 * Each day has its own piece of the band between two dates. Joined up, a week
 * of it is one hollow, with no seams.
 */
export declare function joinBands(shapes: readonly Shape[]): Shape[];
