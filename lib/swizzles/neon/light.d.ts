import type { Frame, Kit } from 'astryx-skeuomorphic/scene';
/**
 * What glows is drawn into a small buffer, then spread. Adding blurs that each
 * double in width with equal weight gives very nearly the inverse-square
 * falloff of a lamp just above a surface: a bright core and a long, thin tail.
 */
export declare function createLightMap({ gl, program, target, drawView }: Kit): {
    /** Start drawing what glows. */
    begin({ view }: Frame): void;
    /** Spread it over the room. */
    end(frame: Frame): void;
    /** All the light reaching each point. */
    readonly near: WebGLTexture;
    /** Which way it comes from, along the surface. */
    readonly toward: WebGLTexture;
};
