/**
 * Chart colours, for `--color-data-*`.
 *
 * Ten hues, with lightness that goes up and down from one to the next, so they
 * stay apart in quiet colours, and for readers who do not see every hue. Move
 * one only with a palette check at hand: neighbours should differ by 15 in OKLab
 * (times 100), by 8 to someone without red or green cones, and stand 3:1 out
 * from the card.
 * Each is [hue, lightness].
 */
const SLOTS = {
  blue: {light: [258, 0.64], dark: [238, 0.84]},
  orange: {light: [53, 0.62], dark: [57, 0.84]},
  purple: {light: [311, 0.44], dark: [311, 0.7]},
  green: {light: [140, 0.44], dark: [142, 0.67]},
  pink: {light: [348, 0.63], dark: [358, 0.84]},
  cyan: {light: [236, 0.46], dark: [237, 0.67]},
  red: {light: [35, 0.44], dark: [23, 0.69]},
  teal: {light: [192, 0.61], dark: [175, 0.81]},
  brown: {light: [77, 0.52], dark: [77, 0.69]},
  indigo: {light: [283, 0.54], dark: [274, 0.77]},
};

/** For amounts: one hue, light to dark, as Astryx has them in both modes. */
const RAMPS = {blue: 252, shamrock: 150, orange: 57, pink: 348, purple: 303, red: 24, teal: 188, yellow: 88};
const STEPS = [[0.94, 0.3], [0.82, 0.8], [0.7, 1], [0.52, 1], [0.34, 0.75]];

/** OKLCH as hex. A colour that a screen cannot show gets as much chroma as it can. */
function hex(lightness, chroma, hue) {
  const angle = (hue * Math.PI) / 180;
  for (let c = chroma; ; c = Math.max(0, c - 0.004)) {
    const [a, b] = [c * Math.cos(angle), c * Math.sin(angle)];
    const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
    const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
    const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;
    const rgb = [
      4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
      -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
      -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
    ];
    if (c > 0 && rgb.some(v => v < -0.0005 || v > 1.0005)) continue;
    return `#${rgb.map(v => {
      const held = Math.min(1, Math.max(0, v));
      const shown = held <= 0.0031308 ? 12.92 * held : 1.055 * held ** (1 / 2.4) - 0.055;
      return Math.round(shown * 255).toString(16).padStart(2, '0');
    }).join('')}`;
  }
}

/**
 * A theme's chart colours. `chroma` is how strong they are: 0.1 is quiet, 0.17
 * is bright. In the dark they can be `deeper`, where that leaves them clear of
 * the card: there is more colour to be had below the lightest tones.
 *
 * `own` is what the theme has instead for some of them, each as
 * [hue, chroma, light, dark]. The first two are in most charts, so they are the
 * theme's own: the first deep, and the next well above it.
 */
export function dataColors(chroma, deeper = 0, own = {}) {
  const tokens = {};
  for (const [name, {light, dark}] of Object.entries(SLOTS)) {
    const mine = own[name];
    tokens[`--color-data-categorical-${name}`] = mine
      ? [hex(mine[2], mine[1], mine[0]), hex(mine[3], mine[1], mine[0])]
      : [hex(light[1], chroma, light[0]), hex(dark[1] - deeper, chroma, dark[0])];
  }
  for (const [name, hue] of Object.entries(RAMPS)) {
    STEPS.forEach(([lightness, share], i) => {
      const step = hex(lightness, chroma * share, hue);
      tokens[`--color-data-${name}-${i + 1}`] = [step, step];
    });
  }
  return tokens;
}
