import type { Kit } from 'astryx-skeumorphic/scene';
/**
 * The wash on the canvas, brushed on once: broad dry strokes, all leaning the
 * same way, each in one of a few hues. It holds amounts of hue and not colours,
 * so both modes share it. Strokes over an edge are repeated opposite.
 */
export declare function brushGround({ gl, program, target }: Kit): WebGLTexture[];
