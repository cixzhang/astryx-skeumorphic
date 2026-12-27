import type {Shape} from './types.js';

/** How much of a step's bar is full, from 0 to 1, while Core animates it. A look that draws it hides Core's own. */
export function stepFill({el}: Pick<Shape, 'el'>): number {
  const {transform} = getComputedStyle(el, '::before');
  return transform === 'none' ? 1 : new DOMMatrixReadOnly(transform).a;
}

/**
 * Each day has its own piece of the band between two dates. Joined up, a week
 * of it is one hollow, with no seams.
 */
export function joinBands(shapes: readonly Shape[]): Shape[] {
  const out: Shape[] = [];
  let band: Shape | null = null;
  for (const shape of shapes) {
    if (shape.target !== 'calendar-range') {
      out.push(shape);
      continue;
    }
    if (band && Math.abs(band.y - shape.y) < 1 && Math.abs(band.x + band.width - shape.x) < 4) {
      band.width = shape.x + shape.width - band.x;
      band.radii = [band.radii[0], shape.radii[1], shape.radii[2], band.radii[3]];
    } else out.push((band = {...shape}));
  }
  return out;
}
