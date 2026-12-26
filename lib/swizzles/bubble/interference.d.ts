/**
 * The colours of a thin film, worked out rather than picked.
 *
 * Light reflects off the front and the back of a soap film. The second path is
 * longer by `2 n d cos(angle)`, and the two reflections cancel for some
 * wavelengths and add up for others. Summing that over the visible spectrum
 * gives one colour per path difference: Newton's series, from black through
 * straw, magenta, blue and green, and paler with every order.
 */
/** The longest path difference in the table, in nanometres. */
export declare const LONGEST_PATH = 1600;
/** RGBA bytes, one row. Linear light, where 255 is twice the average. */
export declare function interferenceTable(): Uint8Array;
