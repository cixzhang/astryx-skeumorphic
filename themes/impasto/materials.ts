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

/** Which way a strip of raised paint runs, and which end of it is the outside. */
type Side = 'top' | 'right' | 'bottom' | 'left';

/**
 * Paint in relief that stands only where `profile` says: pairs of a place
 * across the strip and a height, both from 0 to 1. The noise makes it heavy in
 * some places and thin in others, and where it is level the picture is mid grey.
 */
const strip = (side: Side, long: number, wide: number, frequency: [along: number, across: number], seed: number, depth: number, profile: [number, number][]) => {
  const isRow = side === 'top' || side === 'bottom';
  const [width, height] = isRow ? [long, wide] : [wide, long];
  const ends = {top: 'x2="0" y2="1"', bottom: 'y1="1" x2="0" y2="0"', left: '', right: 'x1="1" x2="0"'}[side];
  const stops = profile.map(([at, high]) => `<stop offset="${at}" stop-opacity="${high}"/>`).join('');
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">` +
    `<linearGradient id="g" ${ends}>${stops}</linearGradient>` +
    `<filter id="p" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">` +
    `<feTurbulence type="fractalNoise" baseFrequency="${(isRow ? frequency : [...frequency].reverse()).join(' ')}" numOctaves="3" seed="${seed}" stitchTiles="stitch"/>` +
    `<feComposite in2="SourceGraphic" operator="arithmetic" k1="1.5" k3="0.1"/>` +
    `<feDiffuseLighting surfaceScale="${depth}" diffuseConstant="0.707" lighting-color="#fff"><feDistantLight azimuth="232" elevation="45"/></feDiffuseLighting>` +
    `</filter><rect width="100%" height="100%" fill="url(#g)" filter="url(#p)"/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg).replace(/'/g, '%27')}")`;
};

/** The ridge a knife pushes up along the edge of a board, one side at a time. */
const ridge = (side: Side, seed: number) =>
  strip(side, 360, 9, [0.014, 0.1], seed, 0.4, [[0, 0.3], [0.2, 0.9], [0.36, 1], [0.6, 0.45], [0.85, 0.08], [1, 0]]);
export const topRidge = ridge('top', 3);
export const otherRidges = [ridge('left', 14), ridge('bottom', 8), ridge('right', 21)].join(', ');

/** A loaded stroke whose bristles show at its sides, and not behind its words. */
export const stroke = strip('top', 320, 32, [0.008, 0.26], 5, 0.6, [[0, 1], [0.1, 1], [0.32, 0.1], [0.7, 0.1], [0.9, 1], [1, 1]]);
