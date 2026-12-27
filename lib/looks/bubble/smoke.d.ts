import { type Frame, type Kit, type Rgba, type Shape } from 'astryx-skeuomorphic/scene';
/** Reads that back where a bubble is drawn. Needs LAMP. */
export declare const SMOKE = "\nuniform sampler2D u_fume;\nuniform vec4 u_smoke; // its colour, and how much there is\n/** How much smoke lies behind p, how lit it is, and how near the rim. */\nvec3 fume(vec2 p) {\n  vec2 at = (p - u_view.xy) / u_view.zw;\n  vec3 here = textureLod(u_fume, vec2(at.x, 1. - at.y), 0.).rgb;\n  at = (p + LAMP * 6. - u_view.xy) / u_view.zw;\n  float toward = textureLod(u_fume, vec2(at.x, 1. - at.y), 0.).r;\n  // A wisp is bright on the side the light meets first.\n  return vec3(1. - exp(-1.35 * here.r - .7 * here.g), clamp(.5 + (here.r - toward) * 1.1, 0., 1.), here.b);\n}\n/** Smoke hanging in c. Colours are squares, as they are in level(). */\nvec3 smoke(vec3 c, vec2 p) {\n  vec3 f = fume(p);\n  vec3 hue = u_smoke.rgb * u_smoke.rgb;\n  vec3 pale = hue * mix(.78, 1.14, f.y);\n  vec3 glow = hue * (.18 + .30 * f.y + .55 * f.z + .30 * f.x);\n  return mix(c, mix(pale, glow, u_dark), f.x * u_smoke.a);\n}\n";
/** The colour a card, a badge or a token was given, if any. */
export declare const hueOf: ({ dataset: { variant, color } }: HTMLElement) => string;
/** The smoke in a card or a banner, or null for one that is clear. */
export declare function smokeIn({ el, kind, target }: Shape, frame: Frame): Rgba | null;
/** Works out all the smoke on the canvas in one small picture. */
export declare function createSmoke({ gl, program, target, drawShape }: Kit): {
    texture: WebGLTexture;
    /** `filled` are the shapes with smoke in them, and how full each is. */
    draw(frame: Frame, dt: number, filled: ReadonlyMap<Shape, number>): void;
};
