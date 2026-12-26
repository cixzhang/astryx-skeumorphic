import type { Kit } from 'astryx-skeuomorphic/scene';
/** Where the picture's edges are, in the bow's own units: one is a loop's length. */
export declare const BOW: {
    left: number;
    right: number;
    top: number;
    bottom: number;
};
/** Paints the bow once. The texture has mipmaps: the blurred ones make its shadow. */
export declare function paintBow({ gl }: Kit): WebGLTexture;
