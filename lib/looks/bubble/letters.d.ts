import { type Frame, type Kit, type Shape } from 'astryx-skeuomorphic/scene';
/** Hides only the ink: the words are still there to press, find and read out. */
export declare const LETTERS_CSS = "[data-skeu-lit][data-skeu-bent] .astryx-segmented-control-item { -webkit-text-fill-color: transparent !important; }";
/** What a bubble needs to bend the words under it. */
export declare const LETTERS = "\nuniform sampler2D u_words; // the words of the groove it slides in\nuniform vec4 u_wordsBox;   // where that groove is: x, y, width, height\nuniform float u_lift;      // 0 at rest, 1 on the move\nvec4 word(vec2 scene) { return textureLod(u_words, (scene - u_wordsBox.xy) / u_wordsBox.zw, 0.); }\n/**\n * Lays the words on c, larger in the middle, and drawn out round its ends. Along\n * its length it curves too, but there they only swell: folded, they are a mess.\n */\nvec3 letters(vec3 c, vec2 dir, float s, float size) {\n  vec2 from = v_scene - v_local * vec2(.05, .14) * u_lift;\n  float bend = pow(smoothstep(.12, 1., s), 2.) * size * 1.15 * u_lift * dir.x * dir.x;\n  // Blue bends more than red.\n  vec4 r = word(from - dir * bend * .94), g = word(from - dir * bend), b = word(from - dir * bend * 1.06);\n  // Side on, the skin is a mirror and hides them.\n  float seen = 1. - .85 * u_lift * smoothstep(.72, .98, s) * dir.x * dir.x;\n  return c * (1. - vec3(r.a, g.a, b.a) * seen) + vec3(r.r, g.g, b.b) * seen;\n}\n";
/** Where the words lie, and how far off its resting place their bubble is. */
export interface Words {
    groove: Shape;
    lift: number;
}
/**
 * Text is above the canvas, where no shader can reach it. So while a selection
 * slides, the words it passes are painted here instead, for it to bend.
 */
export declare function createLetters({ gl, program, drawShape }: Kit): {
    texture: WebGLTexture;
    /** Call after what is behind the words is drawn, and before their bubble. */
    draw(frame: Frame, shape: Shape): Words | null;
    /** Hands every other control its own words back. */
    show(moving: Set<HTMLElement>): void;
    dispose: () => void;
};
