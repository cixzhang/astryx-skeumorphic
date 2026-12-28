import { type Frame, type Kit, type Shape } from 'astryx-skeuomorphic/scene';
/** Hides only the ink: the words are still there to press, find and read out. */
export declare const LETTERS_CSS = "[data-_skeu-lit][data-_skeu-bent], [data-_skeu-lit][data-_skeu-bent] * { -webkit-text-fill-color: transparent !important; }";
/** What a bubble needs to bend the words under it. */
export declare const LETTERS = "\nuniform sampler2D u_words; // the words it holds, or those of the groove it slides in\nuniform vec4 u_wordsBox;   // where those are: x, y, width, height\nuniform float u_lift;      // 0 at rest, 1 on the move\nuniform vec4 u_poke;       // where a finger came down, how far in it is, how strong the ripple from it\nuniform float u_ring;      // how far round that ripple has got\nvec4 word(vec2 scene) { return textureLod(u_words, (scene - u_wordsBox.xy) / u_wordsBox.zw, 0.); }\n/**\n * Lays the words on c. Every bubble bends them by the same skin: on the move it\n * draws them out round its ends, a finger dents it, and letting go sends a ripple\n * across.\n */\nvec3 letters(vec3 c, vec2 dir, float s, float size) {\n  // On the move they are larger in the middle. Along its length the skin curves\n  // too, but there they only swell: folded, they are a mess.\n  vec2 from = v_scene - v_local * vec2(.05, .14) * u_lift;\n  vec2 round = dir * pow(smoothstep(.12, 1., s), 2.) * size * 1.15 * u_lift * dir.x * dir.x;\n  vec2 off = v_local - u_poke.xy;\n  float far = length(off) + .001;\n  float dent = u_poke.z * exp(-far * far / (size * size * 2.4));\n  float ripple = u_poke.w * sin(far * .19 - u_ring) * exp(-far / 120.) * smoothstep(0., 9., far);\n  vec2 bend = off * dent * .24 + off / far * ripple * 2.8;\n  // Loading, the whole skin rolls slowly.\n  float turn = u_busy.y * 12.566;\n  bend += u_busy.x * vec2(sin(v_local.y * .22 + v_local.x * .05 - turn), .8 * cos(v_local.x * .1 - turn));\n  // Blue bends more than red.\n  vec4 r = word(from - round * .94 - bend * .62), g = word(from - round - bend), b = word(from - round * 1.06 - bend * 1.38);\n  // Side on, the skin is a mirror and hides them.\n  float seen = 1. - .85 * u_lift * smoothstep(.72, .98, s) * dir.x * dir.x;\n  return c * (1. - vec3(r.a, g.a, b.a) * seen) + vec3(r.r, g.g, b.b) * seen;\n}\n";
/** Where the words lie, and how far off its resting place their bubble is. */
export interface Words {
    groove: Shape;
    lift: number;
    poke: Poke;
}
/** What a finger does to a bubble's skin: `x` and `y` are from its middle. */
interface Poke {
    x: number;
    y: number;
    dent: number;
    ripple: number;
    ring: number;
}
/**
 * Text is above the canvas, where no shader can reach it. So while a bubble
 * moves, its words are painted here instead, for it to bend.
 */
export declare function createLetters({ gl, program, drawShape }: Kit): {
    texture: WebGLTexture;
    /**
     * The words a bubble bends now, or null while it is at rest. Call after what is
     * behind it is drawn, and before the bubble. `since` is seconds since it was
     * last touched.
     */
    bend(frame: Frame, shape: Shape, since: number): Words | null;
    /** Hands every other control its own words back. */
    show(moving: Set<HTMLElement>): void;
    dispose: () => void;
};
export {};
