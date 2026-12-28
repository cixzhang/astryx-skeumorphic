/** What the outlines of SVG drawings and of icons are read with. */
/** How far each texel is from the edge of what is painted, less than zero inside it. */
export declare function distances({ data, width, height }: ImageData): Float32Array;
/** The outline of one SVG element, or null if it is of a kind that is not known. */
export declare function outline(el: Element): Path2D | null;
/**
 * The corners of a box that is written as a path, as charts write their bars, or
 * null if it is anything else. Top left, top right, bottom right, bottom left.
 */
export declare function boxCorners(d: string, { x: left, y: top, width, height }: {
    x: number;
    y: number;
    width: number;
    height: number;
}): [number, number, number, number] | null;
