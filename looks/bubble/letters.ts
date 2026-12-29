import {createLetters, type Frame, type Kit, type Shape} from 'astryx-skeuomorphic/scene';

/** What a bubble needs to bend the words under it. */
export const LETTERS = /* glsl */ `
uniform sampler2D u_words; // the words it holds, or those of the groove it slides in
uniform vec4 u_wordsBox;   // where those are: x, y, width, height
uniform float u_lift;      // 0 at rest, 1 on the move
uniform vec4 u_poke;       // where a finger came down, how far in it is, how strong the ripple from it
uniform float u_ring;      // how far round that ripple has got
vec4 word(vec2 scene) { return textureLod(u_words, (scene - u_wordsBox.xy) / u_wordsBox.zw, 0.); }
/**
 * Lays the words on c. Every bubble bends them by the same skin: on the move it
 * draws them out round its ends, a finger dents it, and letting go sends a ripple
 * across. \`p\` is v_local on a bubble at rest, for one that swings out of round.
 */
vec3 letters(vec3 c, vec2 p, vec2 dir, float s, float size) {
  // On the move they are larger in the middle. Along its length the skin curves
  // too, but there they only swell: folded, they are a mess.
  vec2 from = v_scene + p - v_local - v_local * vec2(.05, .14) * u_lift;
  vec2 round = dir * pow(smoothstep(.12, 1., s), 2.) * size * 1.15 * u_lift * dir.x * dir.x;
  vec2 off = v_local - u_poke.xy;
  float far = length(off) + .001;
  float dent = u_poke.z * exp(-far * far / (size * size * 2.4));
  float ripple = u_poke.w * sin(far * .19 - u_ring) * exp(-far / 120.) * smoothstep(0., 9., far);
  vec2 bend = off * dent * .24 + off / far * ripple * 2.8;
  // Loading, the whole skin rolls slowly.
  float turn = u_busy.y * 12.566;
  bend += u_busy.x * vec2(sin(v_local.y * .22 + v_local.x * .05 - turn), .8 * cos(v_local.x * .1 - turn));
  // Blue bends more than red.
  vec4 r = word(from - round * .94 - bend * .62), g = word(from - round - bend), b = word(from - round * 1.06 - bend * 1.38);
  // Side on, the skin is a mirror and hides them.
  float seen = 1. - .85 * u_lift * smoothstep(.72, .98, s) * dir.x * dir.x;
  return c * (1. - vec3(r.a, g.a, b.a) * seen) + vec3(r.r, g.g, b.b) * seen;
}
`;

/** Where the words lie, and how far off its resting place their bubble is. */
export interface Words { groove: Shape; lift: number; poke: Poke }
/** What a finger does to a bubble's skin: `x` and `y` are from its middle. */
interface Poke { x: number; y: number; dent: number; ripple: number; ring: number }

/** The words a bubble bends, while it moves or is touched. */
export function createBend(kit: Kit) {
  const letters = createLetters(kit);
  /** Where each bubble was last touched, from its middle. By keyboard, that is its middle. */
  const pokes = new WeakMap<HTMLElement, [number, number]>();
  return {
    texture: letters.texture,
    /**
     * The words a bubble bends now, or null while it is at rest. Call after what is
     * behind it is drawn, and before the bubble. `since` is seconds since it was
     * last touched.
     */
    bend(frame: Frame, shape: Shape, since: number): Words | null {
      if (shape.isDisabled || shape.kind !== 'key') return null;
      // A selection slides over words that lie in its groove. Any other bubble holds its own.
      const groove = (shape.target === 'segmented-control-item' && shape.parent) || shape;
      const slide = letters.slideOf(shape);
      const t = slide ? Math.min(1, Math.abs(slide.off) / 24) : 0;
      const isStill = frame.reducesMotion;
      const ripple = since < 1.3 && !isStill ? Math.exp(-since * 2.6) * Math.min(1, (1.3 - since) * 4) : 0;
      const dent = !isStill && (shape.el.matches(':active') || shape.press < 0.99) ? shape.press : 0;
      if (!slide && ripple < 0.01 && dent < 0.01 && (isStill || shape.busy < 0.01)) return null;
      const tap = [...frame.taps].reverse().find(({x, y}) => x > shape.x && x < shape.x + shape.width && y > shape.y && y < shape.y + shape.height);
      if (tap) pokes.set(shape.el, [tap.x - shape.x - shape.width / 2, tap.y - shape.y - shape.height / 2]);
      if (!letters.load(groove, frame.dpr)) return null;
      if (groove !== shape) letters.lay(frame, groove);
      const [x, y] = pokes.get(shape.el) ?? [0, 0];
      return {groove, lift: t * t * (3 - 2 * t), poke: {x, y, dent, ripple, ring: since * 15}};
    },
    show: letters.show,
    dispose: letters.dispose,
  };
}
