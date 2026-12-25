const uri = (width: number, height: number, body: string) =>
  `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${body}</svg>`,
  ).replace(/'/g, '%27')}")`;

/** Snow settled along a top edge, with a blue shadow under the drift. */
const drift = 'M0 0H48V3.2C45 7 41 7 38 4.2 35 2.6 32 3.4 29 5.6 25 8.4 20 7.2 17 4 14 2.4 11 3 8 5 5 6.6 2 5.6 0 3.2Z';
export const snowcap = uri(
  48,
  9,
  `<path d="${drift}" fill="#0b2c4a" fill-opacity=".28" transform="translate(0 1)"/><path d="${drift}" fill="#fff"/>`,
);

const flake = (x: number, y: number, size: number, turn: number) =>
  `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${size})" stroke="#fff" stroke-opacity=".16" stroke-width="1.3" stroke-linecap="round" fill="none">` +
  [0, 60, 120, 180, 240, 300]
    .map(a => `<path d="M0 0V-9M0-5.5l-2.6-2.4M0-5.5l2.6-2.4" transform="rotate(${a})"/>`)
    .join('') +
  `</g>`;
const dot = (x: number, y: number, r: number) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" fill-opacity=".16"/>`;

/** Snowflakes printed on the wrapping paper. */
export const snowfall = uri(
  220,
  220,
  flake(40, 44, 1.3, 10) + flake(150, 82, 0.9, 25) + flake(82, 160, 1, 0) + flake(188, 176, 1.4, 40) +
    [[96, 28, 2], [198, 30, 1.6], [22, 112, 1.8], [104, 104, 1.4], [134, 138, 2], [30, 196, 1.6], [140, 206, 1.8]]
      .map(([x, y, r]) => dot(x, y, r)).join(''),
);
