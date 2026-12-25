const svg = (body: string) =>
  `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="260" height="260">${body}</svg>`,
  ).replace(/'/g, '%27')}")`;

/** Iron specks: only the darkest peaks of the noise are kept. */
const specks = (id: string, frequency: string, cut: number, seed: number) =>
  `<filter id="${id}" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">` +
  `<feTurbulence type="fractalNoise" baseFrequency="${frequency}" numOctaves="2" seed="${seed}" stitchTiles="stitch"/>` +
  `<feColorMatrix values="0 0 0 0 .2  0 0 0 0 .11  0 0 0 0 .05  14 0 0 0 ${-14 * cut}"/></filter>` +
  `<rect width="260" height="260" filter="url(#${id})" opacity=".3"/>`;

/** Speckled stoneware. */
export const stoneware = svg(specks('a', '.3', 0.74, 3) + specks('b', '.55', 0.72, 8));

/** Leather-hard clay, with the ridges fingers leave on the wheel. */
const ridges = Array.from({length: 10}, (_, i) => {
  const y = i * 26 + 6;
  return (
    `<path d="M0 ${y}h260" stroke="#000" stroke-opacity=".045" stroke-width="7"/>` +
    `<path d="M0 ${y + 8}h260" stroke="#fff" stroke-opacity=".07" stroke-width="5"/>`
  );
}).join('');
export const thrownClay = svg(
  `<filter id="s"><feGaussianBlur stdDeviation="0 2.5"/></filter><g filter="url(#s)">${ridges}</g>${specks('c', '.5', 0.7, 5)}`,
);
