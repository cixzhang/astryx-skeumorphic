/**
 * Paint in relief, for the parts CSS draws by itself: menus, dialogs, and the
 * whole page where there is no WebGL. Noise stands in for the height of the
 * paint and the filter lights it from the upper left. Level paint comes out mid
 * grey, so blended with `hard-light` it leaves the colour under it alone.
 */
const relief = (size: number, frequency: string, seed: number, depth: number, lean = 0) => {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}">` +
    `<filter id="p" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">` +
    `<feTurbulence type="fractalNoise" baseFrequency="${frequency}" numOctaves="3" seed="${seed}" stitchTiles="stitch"/>` +
    `<feDiffuseLighting surfaceScale="${depth}" diffuseConstant="0.707" lighting-color="#fff"><feDistantLight azimuth="${232 + lean}" elevation="45"/></feDiffuseLighting>` +
    `</filter><rect width="100%" height="100%" filter="url(#p)"/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg).replace(/'/g, '%27')}")`;
};

/** A thin wash over primed canvas: hardly there, as text sits on it. */
export const wash = relief(480, '0.014 0.03', 11, 0.35);
/** Paint spread with a knife: long, shallow facets. */
export const knife = relief(520, '0.004 0.028', 23, 0.6);
/** One loaded stroke, close up. */
export const bristle = relief(320, '0.008 0.26', 5, 0.6);
