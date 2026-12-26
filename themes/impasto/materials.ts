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

/** Primed canvas: threads across and threads down, and hardly there, as text sits on it. */
const linen =
  `<svg xmlns="http://www.w3.org/2000/svg" width="360" height="360">` +
  `<filter id="p" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">` +
  `<feTurbulence type="fractalNoise" baseFrequency="0.02 0.42" numOctaves="2" seed="4" stitchTiles="stitch" result="a"/>` +
  `<feTurbulence type="fractalNoise" baseFrequency="0.42 0.02" numOctaves="2" seed="9" stitchTiles="stitch"/>` +
  `<feComposite in2="a" operator="arithmetic" k2="0.5" k3="0.5"/>` +
  `<feDiffuseLighting surfaceScale="0.45" diffuseConstant="0.707" lighting-color="#fff"><feDistantLight azimuth="232" elevation="45"/></feDiffuseLighting>` +
  `</filter><rect width="100%" height="100%" filter="url(#p)"/></svg>`;
export const wash = `url("data:image/svg+xml,${encodeURIComponent(linen).replace(/'/g, '%27')}")`;
/** A wide, thin swipe: long bristle lines, hardly raised. */
export const knife = relief(520, '0.004 0.09', 23, 0.19);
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

/**
 * The dry end of a stroke, laid over its paint: streaks of shade that say the
 * canvas is showing, long and uneven, and closing up before any words.
 */
const dryEnd = (side: 'left' | 'right', wide: number, high: number, seed: number, reach: number) => {
  const ends = side === 'right' ? 'x1="1" x2="0"' : '';
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${wide}" height="${high}" viewBox="0 0 ${wide} ${high}">` +
    `<linearGradient id="g" ${ends}><stop stop-opacity="1"/><stop offset="${reach}" stop-opacity="0.35"/><stop offset="1" stop-opacity="0"/></linearGradient>` +
    `<filter id="p" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">` +
    `<feTurbulence type="fractalNoise" baseFrequency="0.012 0.42" numOctaves="2" seed="${seed}" stitchTiles="stitch"/>` +
    `<feComposite in2="SourceGraphic" operator="arithmetic" k1="1.1" k3="0.55" k4="-0.12"/>` +
    `<feComponentTransfer result="a"><feFuncA type="linear" slope="5" intercept="-2.7"/></feComponentTransfer>` +
    `<feFlood flood-color="#2a333c" flood-opacity="0.21"/><feComposite in2="a" operator="in"/>` +
    `</filter><rect width="100%" height="100%" fill="url(#g)" filter="url(#p)"/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg).replace(/'/g, '%27')}")`;
};
/** For boards, tiled down their two sides, and for one height of button. */
export const boardEnds = [dryEnd('right', 18, 240, 6, 0.5), dryEnd('left', 8, 240, 12, 0.4)].join(', ');
export const strokeEnd = dryEnd('right', 14, 32, 9, 0.5);

/** A loaded stroke whose bristles show at its sides, and not behind its words. */
export const stroke = strip('top', 320, 32, [0.008, 0.26], 5, 0.6, [[0, 0.7], [0.12, 0.8], [0.32, 0.12], [0.7, 0.12], [0.9, 0.8], [1, 0.7]]);
