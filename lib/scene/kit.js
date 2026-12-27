/** GLSL every material can use. Positions are CSS pixels, y down. */
export const GLSL = /* glsl */ `#version 300 es
precision highp float;
precision highp int;

/** Signed distance to a rounded box. r = top left, top right, bottom right, bottom left. */
float roundedBox(vec2 p, vec2 halfSize, vec4 r) {
  vec2 side = p.x > 0. ? r.yz : r.xw;
  float radius = min(p.y > 0. ? side.y : side.x, min(halfSize.x, halfSize.y));
  vec2 q = abs(p) - halfSize + radius;
  return min(max(q.x, q.y), 0.) + length(max(q, 0.)) - radius;
}
/** Outward direction from the nearest edge of that box. */
vec2 roundedBoxNormal(vec2 p, vec2 halfSize, vec4 r) {
  const vec2 e = vec2(.5, 0.);
  vec2 g = vec2(
    roundedBox(p + e.xy, halfSize, r) - roundedBox(p - e.xy, halfSize, r),
    roundedBox(p + e.yx, halfSize, r) - roundedBox(p - e.yx, halfSize, r));
  return g / max(length(g), 1e-4);
}
/** How much of a soft light a shape at signed distance d blocks. */
float softShadow(float d, float blur) {
  float x = d / max(blur, .01);
  return .5 - .5 * sign(x) * (1. - exp(-1.2 * x * x - .6 * abs(x)));
}
float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * .1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float valueNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
             mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
vec3 toLinear(vec3 c) { return mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); }
vec3 toSrgb(vec3 c) { return mix(c * 12.92, 1.055 * pow(max(c, 0.), vec3(1. / 2.4)) - .055, step(.0031308, c)); }
`;
/**
 * A quad placed in scene pixels. `v_scene` stays put as the page scrolls, so
 * use it for texture; `v_local` is measured from the shape's centre.
 */
const VERTEX = /* glsl */ `#version 300 es
precision highp float;
uniform vec4 u_view;   // x, y, width, height of the canvas in the scene
uniform vec4 u_quad;   // x, y, width, height to cover
uniform vec2 u_center;
out vec2 v_scene;
out vec2 v_local;
void main() {
  vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  v_scene = u_quad.xy + corner * u_quad.zw;
  v_local = v_scene - u_center;
  vec2 clip = (v_scene - u_view.xy) / u_view.zw * 2. - 1.;
  gl_Position = vec4(clip.x, -clip.y, 0., 1.);
}`;
/** The uniforms `drawShape` fills in. Declare the ones you use. */
export const SHAPE_UNIFORMS = /* glsl */ `
uniform vec2 u_half;
uniform vec4 u_radii;
uniform vec4 u_color;
uniform vec4 u_parentColor;
uniform float u_press, u_hover, u_focus, u_on, u_opacity, u_id, u_disabled;
uniform float u_time, u_dpr, u_dark;
uniform vec2 u_busy; // how far it is into loading, and for how many rounds
in vec2 v_scene;
in vec2 v_local;
/** How far across the soft band is that crosses a loading part once a round: 0 in its middle, 1 at its edge. */
float simmerAt() {
  float wide = max(20., u_half.x * .4), way = u_half.x + 2.2 * wide;
  return (v_local.x + .35 * v_local.y - mix(-way, way, fract(u_busy.y))) / wide;
}
/** That band, from 0 to 1. A part that is not loading has none. */
float simmer() { float q = simmerAt(); return u_busy.x * exp(-q * q); }
`;
/** Small helpers over WebGL2. `gl` is there for anything they do not cover. */
export function createKit(gl) {
    // Lets a target hold light brighter than white. Where it is missing,
    // `target` falls back to 8 bits.
    const hasFloat = gl.getExtension('EXT_color_buffer_float') != null;
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const compile = (type, source) => {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        return shader;
    };
    /** `fragment` is the body after `GLSL`: its uniforms, outputs and main. */
    const program = (fragment) => {
        const handle = gl.createProgram();
        const shaders = [compile(gl.VERTEX_SHADER, VERTEX), compile(gl.FRAGMENT_SHADER, GLSL + fragment)];
        shaders.forEach(shader => gl.attachShader(handle, shader));
        gl.linkProgram(handle);
        if (!gl.getProgramParameter(handle, gl.LINK_STATUS) && !gl.isContextLost()) {
            const log = shaders.map(shader => gl.getShaderInfoLog(shader)).join('\n');
            throw new Error(`Scene shader failed to build:\n${log}\n${gl.getProgramInfoLog(handle)}`);
        }
        shaders.forEach(shader => gl.deleteShader(shader));
        const uniforms = new Map();
        for (let i = 0; i < gl.getProgramParameter(handle, gl.ACTIVE_UNIFORMS); i++) {
            const { name, type } = gl.getActiveUniform(handle, i);
            uniforms.set(name.replace('[0]', ''), { at: gl.getUniformLocation(handle, name), type });
        }
        return {
            handle,
            set(values) {
                gl.useProgram(handle);
                for (const [name, value] of Object.entries(values)) {
                    const uniform = uniforms.get(name);
                    // The compiler drops uniforms a shader does not read.
                    if (!uniform)
                        continue;
                    const { at, type } = uniform;
                    const list = typeof value === 'object' ? value : [Number(value)];
                    if (type === gl.FLOAT_VEC2)
                        gl.uniform2fv(at, list);
                    else if (type === gl.FLOAT_VEC3)
                        gl.uniform3fv(at, list);
                    else if (type === gl.FLOAT_VEC4)
                        gl.uniform4fv(at, list);
                    else if (type === gl.INT || type === gl.BOOL)
                        gl.uniform1iv(at, list);
                    else
                        gl.uniform1fv(at, list);
                }
            },
            texture(name, texture, unit) {
                gl.useProgram(handle);
                gl.activeTexture(gl.TEXTURE0 + unit);
                gl.bindTexture(gl.TEXTURE_2D, texture);
                const uniform = uniforms.get(name);
                if (uniform)
                    gl.uniform1i(uniform.at, unit);
            },
        };
    };
    /** A tiling texture painted once with Canvas 2D: fibres, brush marks, dust. */
    const paintTexture = (size, paint) => {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = size;
        paint(canvas.getContext('2d'), size);
        const texture = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        return texture;
    };
    /** An offscreen buffer to draw into and sample later, such as a light map. */
    const target = (count = 1) => {
        const framebuffer = gl.createFramebuffer();
        const textures = Array.from({ length: count }, () => gl.createTexture());
        let [width, height] = [0, 0];
        return {
            textures,
            get width() { return width; },
            get height() { return height; },
            resize(w, h) {
                w = Math.max(1, Math.round(w));
                h = Math.max(1, Math.round(h));
                if (w === width && h === height)
                    return;
                [width, height] = [w, h];
                gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
                textures.forEach((texture, i) => {
                    gl.bindTexture(gl.TEXTURE_2D, texture);
                    if (hasFloat)
                        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
                    else
                        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
                    for (const filter of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
                        gl.texParameteri(gl.TEXTURE_2D, filter, gl.LINEAR);
                    for (const wrap of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
                        gl.texParameteri(gl.TEXTURE_2D, wrap, gl.CLAMP_TO_EDGE);
                    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, texture, 0);
                });
                gl.drawBuffers(textures.map((_, i) => gl.COLOR_ATTACHMENT0 + i));
            },
            bind() {
                gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
                gl.viewport(0, 0, width, height);
            },
        };
    };
    /** Back to the page's own canvas. */
    const bindScreen = () => {
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    };
    const viewOf = ({ view }) => [view.x, view.y, view.width, view.height];
    /** Covers the canvas, for the ground or a full-screen pass. */
    const drawView = (program, frame) => {
        program.set({
            u_view: viewOf(frame),
            u_quad: viewOf(frame),
            u_center: [0, 0],
            u_time: frame.time,
            u_dpr: frame.dpr,
            u_dark: frame.isDark,
        });
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    /**
     * Covers one shape plus `margin` pixels all round, for its shadow or glow.
     * Shapes off the canvas are skipped.
     */
    const drawShape = (program, frame, shape, margin) => {
        const { view } = frame;
        if (shape.x - margin > view.x + view.width || shape.x + shape.width + margin < view.x ||
            shape.y - margin > view.y + view.height || shape.y + shape.height + margin < view.y)
            return;
        program.set({
            u_view: viewOf(frame),
            u_quad: [shape.x - margin, shape.y - margin, shape.width + 2 * margin, shape.height + 2 * margin],
            u_center: [shape.x + shape.width / 2, shape.y + shape.height / 2],
            u_half: [shape.width / 2, shape.height / 2],
            u_radii: shape.radii,
            u_color: shape.color,
            u_parentColor: shape.parent?.color ?? frame.ground,
            u_press: shape.press,
            u_hover: shape.hover,
            u_focus: shape.focus,
            u_on: shape.on,
            u_opacity: shape.opacity,
            u_disabled: shape.isDisabled,
            u_busy: [shape.busy, shape.rounds],
            u_id: shape.id,
            u_time: frame.time,
            u_dpr: frame.dpr,
            u_dark: frame.isDark,
        });
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    return { gl, program, paintTexture, target, bindScreen, drawView, drawShape };
}
