/**
 * Textures drawn as small tiling SVGs. Each averages mid-grey, so `hard-light`
 * blending adds grain without shifting the colour underneath. One file then
 * serves light mode, dark mode and every tinted card.
 */
const svg = (size: number, body: string) =>
  `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}">${body}</svg>`,
  ).replace(/'/g, '%27')}")`;

/** Unlit grey noise. `strength` is its contrast around mid-grey. */
const grain = (id: string, size: number, frequency: string, octaves: number, strength: number) => {
  const row = `${strength} 0 0 0 ${(0.5 - strength / 2).toFixed(3)}`;
  return (
    `<filter id="${id}" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">` +
    `<feTurbulence type="fractalNoise" baseFrequency="${frequency}" numOctaves="${octaves}" seed="4" stitchTiles="stitch"/>` +
    `<feColorMatrix values="${row} ${row} ${row} 0 0 0 0 1"/></filter>` +
    `<rect width="${size}" height="${size}" filter="url(#${id})"/>`
  );
};

/** Deterministic scatter, so a rebuild always writes the same file. */
const scatter = (count: number) => {
  let seed = 7;
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  return Array.from({length: count}, () => [next(), next(), next(), next()]);
};

const PAPER = 320;
/** Stray cotton fibres: short, hair-thin and slightly curled. */
const fibres = scatter(46)
  .map(([a, b, c, d]) => {
    const [x, y] = [16 + a * (PAPER - 32), 16 + b * (PAPER - 32)];
    const angle = c * Math.PI * 2;
    const length = 5 + d * 9;
    const [dx, dy] = [Math.cos(angle) * length, Math.sin(angle) * length];
    const n = (v: number) => v.toFixed(1);
    return `<path d="M${n(x)} ${n(y)}q${n(dx / 2 - dy * 0.3)} ${n(dy / 2 + dx * 0.3)} ${n(dx)} ${n(dy)}" stroke="${c > 0.5 ? '#000' : '#fff'}" stroke-opacity="${(0.07 + d * 0.1).toFixed(2)}"/>`;
  })
  .join('');

/** Uncoated card: almost flat, with a very fine tooth and a few fibres. */
export const paper = svg(
  PAPER,
  grain('t', PAPER, '.9', 2, 0.13) + `<g fill="none" stroke-width=".7">${fibres}</g>`,
);

/** Pressed wool felt: soft and matted, coarser than the paper on it. */
export const felt = svg(240, grain('w', 240, '.35 .5', 4, 0.15));
