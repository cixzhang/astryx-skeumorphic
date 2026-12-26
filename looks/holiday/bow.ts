import type {Kit} from 'astryx-skeuomorphic/scene';

/**
 * A satin bow, modelled as strips of ribbon, lit once with real shadows, and
 * kept as a picture. Red holds how much light each point gets, green its
 * satin highlight, blue how much of it faces away, alpha where there is ribbon.
 */

type Vec = [number, number, number];
const add = (...vs: Vec[]): Vec => [0, 1, 2].map(i => vs.reduce((sum, v) => sum + v[i], 0)) as Vec;
const mul = (v: Vec, k: number): Vec => [v[0] * k, v[1] * k, v[2] * k];
const sub = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (v: Vec): Vec => mul(v, 1 / (Math.hypot(...v) || 1));
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** One strip: u runs along it from 0 to 1, v across it from -1 to 1. */
interface Strip {
  at: (u: number, v: number) => Vec;
  /** How tucked in a place is, from 0, open to the light, to 1. */
  tuck: (u: number) => number;
  steps: number;
}

/** A loop: out from the knot over the top, round, and back underneath. */
function loop(side: number, tilt: number, reach: number, open: number, lean: number): Strip {
  const out: Vec = [side * Math.cos(tilt), Math.sin(tilt), 0];
  // The loop stands up off the parcel and leans, so one sees into its mouth.
  const up: Vec = [-out[1] * side * -Math.sin(lean), -Math.cos(tilt) * Math.sin(lean), Math.cos(lean)];
  const wide = unit(cross(out, up));
  return {
    steps: 72,
    at(u, v) {
      const turn = 2 * Math.PI * u;
      const far = (1 - Math.cos(turn)) / 2;
      const r = reach * Math.pow(far, 0.78);
      const high = open * Math.sin(turn) * Math.pow(Math.sin(Math.PI * u), 0.75);
      const half = 0.1 + 0.27 * smooth(0, 0.62, far);
      // Gathered at the knot, the ribbon goes into pleats that run out and die.
      const gather = Math.pow(1 - far, 2.2);
      const pleat = 0.05 * gather * Math.cos(v * 7.5 + side) + 0.035 * Math.pow(1 - far, 1.1) * Math.cos(v * 3.4 + 0.6 + side * 0.7);
      const cup = -0.045 * v * v * far;
      const slack = 0.02 * Math.sin(v * 2.1 + u * 9 + side) * far;
      return add(mul(out, r), mul(up, high + pleat + cup + slack), mul(wide, v * half), [0, 0, 0.13]);
    },
    tuck: u => Math.pow(1 - (1 - Math.cos(2 * Math.PI * u)) / 2, 2.4),
  };
}

function tail(side: number, turn: number, reach: number): Strip {
  const out: Vec = [side * Math.sin(turn), Math.cos(turn), 0];
  const wide: Vec = [Math.cos(turn), -side * Math.sin(turn), 0];
  return {
    steps: 48,
    at(u, v) {
      // Cut on the slant.
      const r = u * (reach + side * v * 0.13);
      const half = 0.085 + 0.12 * smooth(0, 0.55, u);
      const gather = Math.pow(1 - u, 2.4);
      const wave = 0.06 * Math.sin(u * 5.2 + side * 0.6) * u + 0.045 * gather * Math.cos(v * 6 + side);
      const twist = 0.1 * v * Math.sin(u * 3.4 + side) * u;
      const drift = side * 0.05 * Math.sin(u * 3.1);
      return add(mul(out, r), mul(wide, v * half + drift), [0, 0, 0.05 + wave + twist + 0.05 * (1 - u)]);
    },
    tuck: u => Math.pow(1 - u, 4),
  };
}

const knot: Strip = {
  steps: 28,
  at(u, v) {
    const turn = Math.PI * (u * 1.24 - 0.12);
    const half = 0.115 * (1 + 0.16 * Math.sin(turn));
    const pleat = 0.014 * Math.cos(v * 8.2 + 0.5 + Math.sin(u * 3) * 0.5);
    const round = 0.05 * (1 - v * v * v * v);
    return [v * half + 0.008 * Math.sin(u * 5), -Math.cos(turn) * (0.15 + round + pleat), 0.16 + Math.sin(turn) * (0.13 + round + pleat)];
  },
  tuck: () => 0,
};

const STRIPS = [
  tail(-1, 0.52, 0.88), tail(1, 0.42, 0.98),
  loop(-1, -0.1, 1, 0.3, 0.62), loop(1, -0.16, 0.95, 0.29, 0.58),
  knot,
];

const ACROSS = 18;
/** position, normal, along, tuck and place across, for each corner. */
function mesh(): Float32Array {
  const out: number[] = [];
  const e = 1e-3;
  for (const {at, tuck, steps} of STRIPS) {
    const corner = (i: number, j: number) => {
      const [u, v] = [i / steps, (j / ACROSS) * 2 - 1];
      const along = unit(sub(at(u + e, v), at(u - e, v)));
      const over = sub(at(u, v + e), at(u, v - e));
      return [...at(u, v), ...unit(cross(along, over)), ...along, tuck(u), v];
    };
    for (let i = 0; i < steps; i++) {
      for (let j = 0; j < ACROSS; j++) {
        const [a, b, c, d] = [corner(i, j), corner(i + 1, j), corner(i, j + 1), corner(i + 1, j + 1)];
        out.push(...a, ...b, ...c, ...c, ...b, ...d);
      }
    }
  }
  return new Float32Array(out);
}
const STRIDE = 11;

const LAMP = unit([-0.5, -0.66, 0.78]);
/** Where the picture's edges are, in the bow's own units: one is a loop's length. */
export const BOW = {left: -1.16, right: 1.16, top: -0.66, bottom: 1.08};

const VERTEX = /* glsl */ `#version 300 es
precision highp float;
layout(location = 0) in vec3 a_at;
layout(location = 1) in vec3 a_normal;
layout(location = 2) in vec3 a_along;
layout(location = 3) in vec2 a_more;
uniform vec4 u_frame;
uniform mat3 u_lamp;
uniform bool u_fromLamp;
out vec3 v_normal, v_along, v_lamp;
out vec2 v_more;
void main() {
  v_normal = a_normal;
  v_along = a_along;
  v_more = a_more;
  v_lamp = u_lamp * a_at / 1.7;
  if (u_fromLamp) { gl_Position = vec4(v_lamp.xy, -v_lamp.z, 1.); return; }
  vec2 clip = (a_at.xy - u_frame.xy) / (u_frame.zw - u_frame.xy) * 2. - 1.;
  gl_Position = vec4(clip.x, clip.y, -a_at.z * .5, 1.);
}`;
const FRAGMENT = /* glsl */ `#version 300 es
precision highp float;
precision highp sampler2DShadow;
in vec3 v_normal, v_along, v_lamp;
in vec2 v_more;
uniform sampler2DShadow u_shadow;
uniform vec3 u_toLamp;
uniform bool u_fromLamp;
out vec4 color;
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(float x) { float i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(hash(vec2(i, 3.)), hash(vec2(i + 1., 3.)), f); }
void main() {
  color = vec4(0.);
  if (u_fromLamp) return;
  vec3 n = normalize(v_normal);
  bool isBack = n.z < 0.;
  if (isBack) n = -n;
  vec3 t = normalize(v_along);
  vec3 toEye = vec3(0., 0., 1.);

  vec3 at = vec3(v_lamp.xy * .5 + .5, -v_lamp.z * .5 + .5);
  float lit = 0.;
  for (int i = 0; i < 25; i++) {
    vec2 step = vec2(i % 5 - 2, i / 5 - 2) * .0075;
    lit += texture(u_shadow, vec3(at.xy + step, at.z - .012 - .006 * length(step) / .0075));
  }
  lit /= 25.;

  float facing = dot(n, u_toLamp);
  float key = max(0., facing * .82 + .18) * mix(.12, 1., lit);
  float sky = .5 + .5 * dot(n, normalize(vec3(-.1, -.75, .65)));
  float open = 1. - .8 * v_more.x;
  float body = (key * .82 + sky * .3) * open;

  // Threads along the ribbon spread the highlight across it.
  float thread = noise((v_more.y + 1.) * 34.) - .5;
  vec3 h = normalize(u_toLamp + toEye);
  float th = dot(t, h);
  float across = sqrt(max(0., 1. - th * th));
  float face = smoothstep(-.05, .5, facing);
  float shine = (pow(across, 14.) * .4 + pow(across, 90.) * .6) * pow(max(dot(n, h), 0.), 3.) * face * mix(.1, 1., lit);
  shine += .1 * pow(1. - abs(n.z), 3.) * sky;
  shine *= 1. + thread * .5;
  body *= 1. + thread * .1;
  float rim = 1. - abs(v_more.y);
  body *= 1. - .22 * exp(-pow((rim - .13) / .035, 2.));
  color = vec4(body / 1.4, shine * open, isBack ? 1. : 0., 1.);
}`;

/** Paints the bow once. The texture has mipmaps: the blurred ones make its shadow. */
export function paintBow({gl}: Kit): WebGLTexture {
  const program = gl.createProgram()!;
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) {
    throw new Error(`Bow shader failed to build:\n${gl.getProgramInfoLog(program)}`);
  }
  gl.useProgram(program);
  const at = (name: string) => gl.getUniformLocation(program, name);

  const before = gl.getParameter(gl.VERTEX_ARRAY_BINDING);
  const array = gl.createVertexArray();
  gl.bindVertexArray(array);
  const buffer = gl.createBuffer();
  const vertices = mesh();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
  [[0, 3, 0], [1, 3, 3], [2, 3, 6], [3, 2, 9]].forEach(([index, size, offset]) => {
    gl.enableVertexAttribArray(index);
    gl.vertexAttribPointer(index, size, gl.FLOAT, false, STRIDE * 4, offset * 4);
  });

  const side = unit(cross([0, 1, 0], LAMP));
  const over = cross(LAMP, side);
  // Column by column: each row of the lamp's view is one of its axes.
  gl.uniformMatrix3fv(at('u_lamp'), false, [side[0], over[0], LAMP[0], side[1], over[1], LAMP[1], side[2], over[2], LAMP[2]]);
  gl.uniform3fv(at('u_toLamp'), LAMP);
  gl.uniform4f(at('u_frame'), BOW.left, BOW.top, BOW.right, BOW.bottom);
  gl.uniform1i(at('u_shadow'), 0);
  gl.disable(gl.BLEND);
  gl.disable(gl.CULL_FACE);
  gl.enable(gl.DEPTH_TEST);

  const SHADOW = 1024;
  const shadow = gl.createTexture()!;
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, shadow);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SHADOW, SHADOW);
  for (const name of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, name, gl.LINEAR);
  for (const name of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, name, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
  const framebuffer = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shadow, 0);
  gl.drawBuffers([gl.NONE]);
  gl.viewport(0, 0, SHADOW, SHADOW);
  gl.clear(gl.DEPTH_BUFFER_BIT);
  gl.bindTexture(gl.TEXTURE_2D, null);
  gl.uniform1i(at('u_fromLamp'), 1);
  gl.drawArrays(gl.TRIANGLES, 0, vertices.length / STRIDE);

  const [width, height] = [1024, 768];
  const picture = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, picture);
  gl.texStorage2D(gl.TEXTURE_2D, 11, gl.RGBA8, width, height);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  for (const name of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, name, gl.CLAMP_TO_EDGE);
  const depth = gl.createRenderbuffer();
  gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
  gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, width, height);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, picture, 0);
  gl.drawBuffers([gl.COLOR_ATTACHMENT0]);
  gl.viewport(0, 0, width, height);
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.bindTexture(gl.TEXTURE_2D, shadow);
  gl.uniform1i(at('u_fromLamp'), 0);
  gl.drawArrays(gl.TRIANGLES, 0, vertices.length / STRIDE);

  gl.bindTexture(gl.TEXTURE_2D, picture);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.disable(gl.DEPTH_TEST);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.bindVertexArray(before);
  gl.deleteVertexArray(array);
  gl.deleteBuffer(buffer);
  gl.deleteTexture(shadow);
  gl.deleteRenderbuffer(depth);
  gl.deleteFramebuffer(framebuffer);
  gl.deleteProgram(program);
  return picture;
}
