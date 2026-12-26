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
export const LONGEST_PATH = 1600;
const STEPS = 1024;

// CIE 1931 colour matching, as the sums of Gaussians by Wyman, Sloan & Shirley.
const lobe = (x: number, peak: number, below: number, above: number) =>
  Math.exp(-0.5 * ((x - peak) / (x < peak ? below : above)) ** 2);
const toXyz = (nm: number) => [
  1.056 * lobe(nm, 599.8, 37.9, 31) + 0.362 * lobe(nm, 442, 16, 26.7) - 0.065 * lobe(nm, 501.1, 20.4, 26.2),
  0.821 * lobe(nm, 568.8, 46.9, 40.5) + 0.286 * lobe(nm, 530.9, 16.3, 31.1),
  1.217 * lobe(nm, 437, 11.8, 36) + 0.681 * lobe(nm, 459, 26, 13.8),
];
const toRgb = ([x, y, z]: number[]) => [
  3.2406 * x - 1.5372 * y - 0.4986 * z,
  -0.9689 * x + 1.8758 * y + 0.0415 * z,
  0.0557 * x - 0.204 * y + 1.057 * z,
];

/** RGBA bytes, one row. Linear light, where 255 is twice the average. */
export function interferenceTable(): Uint8Array {
  const table = new Uint8Array(STEPS * 4);
  const sum = (weight: (nm: number) => number) => {
    const total = [0, 0, 0];
    for (let nm = 380; nm <= 780; nm += 5) toXyz(nm).forEach((v, i) => (total[i] += v * weight(nm)));
    return toRgb(total);
  };
  const white = sum(() => 1);
  for (let i = 0; i < STEPS; i++) {
    const path = (i / (STEPS - 1)) * LONGEST_PATH;
    // One of the two reflections flips over, so a film of no thickness is black.
    const rgb = sum(nm => 2 * Math.sin((Math.PI * path) / nm) ** 2).map((v, c) => v / white[c]);
    // Pull colours no screen can show back in range without changing their hue.
    const grey = (rgb[0] + rgb[1] + rgb[2]) / 3;
    const low = Math.min(...rgb);
    const keep = low < 0 ? grey / (grey - low) : 1;
    rgb.forEach((v, c) => (table[i * 4 + c] = Math.min(255, Math.max(0, (grey + (v - grey) * keep) * 127.5))));
    table[i * 4 + 3] = 255;
  }
  return table;
}
