/** [x, y, radius] for each bubble. None crosses the tile edge, so it repeats. */
const PLACES = [
  [58, 70, 34], [170, 40, 14], [284, 92, 46], [128, 160, 22], [222, 206, 12],
  [48, 250, 18], [318, 238, 24], [150, 296, 40], [262, 316, 16], [20, 150, 9],
];

const bubble = ([x, y, r]: number[]) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#f)"/>` +
  `<ellipse cx="${x - r * 0.38}" cy="${y - r * 0.42}" rx="${r * 0.24}" ry="${r * 0.14}" fill="#fff" fill-opacity=".3" transform="rotate(-40 ${x - r * 0.38} ${y - r * 0.42})"/>`;

export const bubbles = `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="360" height="360"><defs><radialGradient id="f">` +
    `<stop offset=".62" stop-color="#fff" stop-opacity=".04"/><stop offset=".84" stop-color="#8ff0ff" stop-opacity=".12"/>` +
    `<stop offset=".93" stop-color="#ff9be6" stop-opacity=".16"/><stop offset="1" stop-color="#fff" stop-opacity=".24"/>` +
    `</radialGradient></defs>${PLACES.map(bubble).join('')}</svg>`,
).replace(/'/g, '%27')}")`;
