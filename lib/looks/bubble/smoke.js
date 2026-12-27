import { SHAPE_UNIFORMS, statusOf } from 'astryx-skeuomorphic/scene';
/** Smoke pixels to a CSS pixel. It is soft, so few are plenty. */
const SCALE = 0.6;
/**
 * How thick the smoke is inside one shape. Red is the fine wisps near the
 * front, green the soft bank behind them, blue the light coming in at the rim.
 */
const FUME = /* glsl */ `
${SHAPE_UNIFORMS}
uniform float u_seed, u_drift, u_stir;
uniform float u_full; // 0 lies along the bottom, 1 fills the bubble
out vec4 color;
void main() {
  float d = roundedBox(v_local, u_half, u_radii);
  if (d > 2.) discard;
  float size = min(u_half.x, u_half.y);
  float grain = mix(74., clamp(size * 1.9, 24., 46.), u_full);
  vec2 p = v_local / grain;
  vec2 from = vec2(fract(u_seed * .618), fract(u_seed * .414)) * 60.;

  // Air folds smoke over and over, each fold smaller and across the last.
  float t = u_drift * .032;
  vec2 q = p * vec2(.8, 1.) + from;
  q += 1.3 * vec2(valueNoise(q * .7 + vec2(t, 4.)), valueNoise(q * .7 + vec2(9., -t)));
  float reach = .55, turns = 1.35;
  for (int i = 0; i < 4; i++) {
    float k = float(i);
    q += reach * sin(q.yx * turns + vec2(1.7, 4.1) * k + vec2(t, -t * 1.3) * (2. + k) + u_stir * (.5 + .2 * k));
    q = mat2(.80, .60, -.60, .80) * q;
    reach *= .56;
    turns *= 1.7;
  }
  float sheet = smoothstep(.25, .9, valueNoise(q * .8));
  // A fold seen along its length is a wisp, with finer ones beside it.
  vec2 fold = 1. - abs(2. * vec2(valueNoise(q * .95 + 17.), valueNoise(q * 1.9 + 31.)) - 1.);
  float wisp = pow(fold.x, 2.4) * .8 + pow(fold.y, 3.) * .35 * (.3 + sheet);
  float bank = valueNoise(p * .55 + from.yx + vec2(-t, t * .6));

  // It has settled along the bottom, and creeps up the sides.
  float above = u_half.y - v_local.y;
  float beside = u_half.x - abs(v_local.x);
  float height = u_half.y * (.34 + .75 * bank) * (1. + 1.3 * exp(-beside / 46.));
  float settled = exp(-pow(above / max(height, 1.), 1.5));
  float lies = mix(.07 + .95 * settled, .62 + .38 * smoothstep(-1., 1., v_local.y / u_half.y), u_full);

  float near = lies * (sheet * .45 + wisp * .8);
  float far = lies * lies * (.2 + .7 * bank);
  // Light comes in all round the rim, most of all on the window's side.
  vec2 rim = roundedBoxNormal(v_local, u_half, u_radii);
  float lit = exp(d / min(30., size * .8)) * (.55 + .45 * abs(dot(rim, vec2(-.6, -.8))));
  color = vec4(near, far, clamp(lit, 0., 1.), 1.);
}`;
/** Reads that back where a bubble is drawn. Needs LAMP. */
export const SMOKE = /* glsl */ `
uniform sampler2D u_fume;
uniform vec4 u_smoke; // its colour, and how much there is
/** How much smoke lies behind p, how lit it is, and how near the rim. */
vec3 fume(vec2 p) {
  vec2 at = (p - u_view.xy) / u_view.zw;
  vec3 here = textureLod(u_fume, vec2(at.x, 1. - at.y), 0.).rgb;
  at = (p + LAMP * 6. - u_view.xy) / u_view.zw;
  float toward = textureLod(u_fume, vec2(at.x, 1. - at.y), 0.).r;
  // A wisp is bright on the side the light meets first.
  return vec3(1. - exp(-1.35 * here.r - .7 * here.g), clamp(.5 + (here.r - toward) * 1.1, 0., 1.), here.b);
}
/** Smoke hanging in c. Colours are squares, as they are in level(). */
vec3 smoke(vec3 c, vec2 p) {
  vec3 f = fume(p);
  vec3 hue = u_smoke.rgb * u_smoke.rgb;
  vec3 pale = hue * mix(.78, 1.14, f.y);
  vec3 glow = hue * (.18 + .30 * f.y + .55 * f.z + .30 * f.x);
  return mix(c, mix(pale, glow, u_dark), f.x * u_smoke.a);
}
`;
/** A number that differs from one card's words to the next. */
const wordsOf = (el) => [...(el.textContent ?? '').slice(0, 60)].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) % 1009, 7);
const STATUS = { info: 'blue', success: 'green', warning: 'yellow', error: 'red' };
const HUES = ['blue', 'cyan', 'green', 'orange', 'pink', 'purple', 'red', 'teal', 'yellow'];
/** The colour a card, a badge or a token was given, if any. */
export const hueOf = ({ dataset: { variant = '', color = '' } }) => STATUS[variant] ?? HUES.find(name => name === variant || name === color);
/** The smoke in a card or a banner, or null for one that is clear. */
export function smokeIn({ el, kind, target }, frame) {
    if (kind !== 'sheet')
        return null;
    const hue = target === 'banner' ? STATUS[el.dataset.status ?? ''] : target === 'field-status' ? STATUS[statusOf({ el }) ?? ''] : hueOf(el);
    if (!hue)
        return null;
    const [r, g, b, a] = frame.token(`--skeu-smoke-${hue}`);
    // A banner's words are coloured too, so they need it thinner.
    return [r, g, b, target === 'banner' || target === 'field-status' ? a * 0.6 : a];
}
/** Works out all the smoke on the canvas in one small picture. */
export function createSmoke({ gl, program, target, drawShape }) {
    const fume = program(FUME);
    const plate = target();
    const seeds = new WeakMap();
    // Its own clock, so that a picture left up for a while does not jump on.
    let drift = 0;
    return {
        texture: plate.textures[0],
        /** `filled` are the shapes with smoke in them, and how full each is. */
        draw(frame, dt, filled) {
            if (!frame.reducesMotion)
                drift += dt;
            const { view } = frame;
            plate.resize(view.width * SCALE, view.height * SCALE);
            plate.bind();
            gl.disable(gl.BLEND);
            for (const [shape, full] of filled) {
                if (!seeds.has(shape.el))
                    seeds.set(shape.el, wordsOf(shape.el));
                fume.set({
                    u_seed: seeds.get(shape.el),
                    u_drift: drift,
                    u_full: full,
                    u_stir: frame.reducesMotion ? 0 : shape.hover * 0.35 + shape.press * 0.5,
                });
                drawShape(fume, frame, shape, 2);
            }
        },
    };
}
