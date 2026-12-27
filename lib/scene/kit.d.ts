import type { Frame, Shape } from './types.js';
type Uniform = number | boolean | readonly number[];
/** GLSL every material can use. Positions are CSS pixels, y down. */
export declare const GLSL = "#version 300 es\nprecision highp float;\nprecision highp int;\n\n/** Signed distance to a rounded box. r = top left, top right, bottom right, bottom left. */\nfloat roundedBox(vec2 p, vec2 halfSize, vec4 r) {\n  vec2 side = p.x > 0. ? r.yz : r.xw;\n  float radius = min(p.y > 0. ? side.y : side.x, min(halfSize.x, halfSize.y));\n  vec2 q = abs(p) - halfSize + radius;\n  return min(max(q.x, q.y), 0.) + length(max(q, 0.)) - radius;\n}\n/** Outward direction from the nearest edge of that box. */\nvec2 roundedBoxNormal(vec2 p, vec2 halfSize, vec4 r) {\n  const vec2 e = vec2(.5, 0.);\n  vec2 g = vec2(\n    roundedBox(p + e.xy, halfSize, r) - roundedBox(p - e.xy, halfSize, r),\n    roundedBox(p + e.yx, halfSize, r) - roundedBox(p - e.yx, halfSize, r));\n  return g / max(length(g), 1e-4);\n}\n/** How much of a soft light a shape at signed distance d blocks. */\nfloat softShadow(float d, float blur) {\n  float x = d / max(blur, .01);\n  return .5 - .5 * sign(x) * (1. - exp(-1.2 * x * x - .6 * abs(x)));\n}\nfloat hash(vec2 p) {\n  vec3 q = fract(vec3(p.xyx) * .1031);\n  q += dot(q, q.yzx + 33.33);\n  return fract((q.x + q.y) * q.z);\n}\nfloat valueNoise(vec2 p) {\n  vec2 i = floor(p), f = fract(p);\n  f = f * f * (3. - 2. * f);\n  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),\n             mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);\n}\nvec3 toLinear(vec3 c) { return mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); }\nvec3 toSrgb(vec3 c) { return mix(c * 12.92, 1.055 * pow(max(c, 0.), vec3(1. / 2.4)) - .055, step(.0031308, c)); }\n";
/** The uniforms `drawShape` fills in. Declare the ones you use. */
export declare const SHAPE_UNIFORMS = "\nuniform vec2 u_half;\nuniform vec4 u_radii;\nuniform vec4 u_color;\nuniform vec4 u_parentColor;\nuniform float u_press, u_hover, u_focus, u_on, u_opacity, u_id, u_disabled;\nuniform float u_time, u_dpr, u_dark;\nuniform vec2 u_busy; // how far it is into loading, and for how many rounds\nin vec2 v_scene;\nin vec2 v_local;\n/** How far across the soft band is that crosses a loading part once a round: 0 in its middle, 1 at its edge. */\nfloat simmerAt() {\n  float wide = max(20., u_half.x * .4), way = u_half.x + 2.2 * wide;\n  return (v_local.x + .35 * v_local.y - mix(-way, way, fract(u_busy.y))) / wide;\n}\n/** That band, from 0 to 1. A part that is not loading has none. */\nfloat simmer() { float q = simmerAt(); return u_busy.x * exp(-q * q); }\n";
export interface Program {
    readonly handle: WebGLProgram;
    set: (values: Record<string, Uniform>) => void;
    /** Binds a texture to a sampler uniform. */
    texture: (name: string, texture: WebGLTexture, unit: number) => void;
}
export interface Target {
    readonly textures: WebGLTexture[];
    readonly width: number;
    readonly height: number;
    resize: (width: number, height: number) => void;
    bind: () => void;
}
export type Kit = ReturnType<typeof createKit>;
/** Small helpers over WebGL2. `gl` is there for anything they do not cover. */
export declare function createKit(gl: WebGL2RenderingContext): {
    gl: WebGL2RenderingContext;
    program: (fragment: string) => Program;
    paintTexture: (size: number, paint: (context: CanvasRenderingContext2D, size: number) => void) => WebGLTexture;
    target: (count?: number) => Target;
    bindScreen: () => void;
    drawView: (program: Program, frame: Frame) => void;
    drawShape: (program: Program, frame: Frame, shape: Shape, margin: number) => void;
};
export {};
