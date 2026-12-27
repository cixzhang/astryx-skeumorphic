import { type Frame, type Kit, type Shape } from 'astryx-skeuomorphic/scene';
/** Hides only the ink: the words are still there to press, find and read out. */
export declare const LETTERS_CSS = "[data-skeu-lit][data-skeu-bent]:is(.astryx-button, .astryx-toggle-button), [data-skeu-lit][data-skeu-bent] .astryx-segmented-control-item { -webkit-text-fill-color: transparent !important; }";
/** What a bubble needs to bend the words under it. */
export declare const LETTERS = "\nuniform sampler2D u_words; // the words of the groove it slides in\nuniform vec4 u_wordsBox;   // where that groove is: x, y, width, height\nuniform float u_lift;      // 0 at rest, 1 on the move\nvec4 word(vec2 scene) { return textureLod(u_words, (scene - u_wordsBox.xy) / u_wordsBox.zw, 0.); }\n/**\n * Lays the words on c, larger in the middle, and drawn out round its ends. Along\n * its length it curves too, but there they only swell: folded, they are a mess.\n */\nvec3 letters(vec3 c, vec2 dir, float s, float size) {\n  vec2 from = v_scene - v_local * vec2(.05, .14) * u_lift;\n  float bend = pow(smoothstep(.12, 1., s), 2.) * size * 1.15 * u_lift * dir.x * dir.x;\n  // Blue bends more than red.\n  vec4 r = word(from - dir * bend * .94), g = word(from - dir * bend), b = word(from - dir * bend * 1.06);\n  // Side on, the skin is a mirror and hides them.\n  float seen = 1. - .85 * u_lift * smoothstep(.72, .98, s) * dir.x * dir.x;\n  return c * (1. - vec3(r.a, g.a, b.a) * seen) + vec3(r.r, g.g, b.b) * seen;\n}\nuniform vec4 u_poke;  // where a finger came down, how far in it is, how strong the ripple from it\nuniform float u_ring; // how far round that ripple has got\n/** Lays a button's words on c. A finger dents the skin over them, and letting go sends a ripple across. */\nvec3 poked(vec3 c) {\n  vec2 off = v_local - u_poke.xy;\n  float far = length(off) + .001;\n  float dent = u_poke.z * exp(-far * far / (u_half.y * u_half.y * 2.4));\n  float ripple = u_poke.w * sin(far * .19 - u_ring) * exp(-far / 120.) * smoothstep(0., 9., far);\n  vec2 bend = off * dent * .24 + off / far * ripple * 2.8;\n  // Loading, the whole skin rolls slowly.\n  float turn = u_busy.y * 12.566;\n  bend += u_busy.x * vec2(sin(v_local.y * .22 + v_local.x * .05 - turn), .8 * cos(v_local.x * .1 - turn));\n  vec4 r = word(v_scene - bend * .62), g = word(v_scene - bend), b = word(v_scene - bend * 1.38);\n  return c * (1. - vec3(r.a, g.a, b.a)) + vec3(r.r, g.g, b.b);\n}\n";
/** Where the words lie, and how far off its resting place their bubble is. */
export interface Words {
    groove: Shape;
    lift: number;
    poke?: Poke;
}
/** What a finger does to a button's skin: `x` and `y` are from its middle. */
export interface Poke {
    x: number;
    y: number;
    dent: number;
    ripple: number;
    ring: number;
}
/**
 * Text is above the canvas, where no shader can reach it. So while a selection
 * slides, the words it passes are painted here instead, for it to bend.
 */
export declare function createLetters({ gl, program, drawShape }: Kit): {
    texture: WebGLTexture;
    /** Call after what is behind the words is drawn, and before their bubble. */
    draw(frame: Frame, shape: Shape): Words | null;
    /** The same for a button, whose bubble covers all its words. Null while nothing bends them. */
    press(frame: Frame, shape: Shape, since: number): Words | null;
    /** Hands every other control its own words back. */
    show(moving: Set<HTMLElement>): void;
    dispose: () => void;
};
