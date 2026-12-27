import type {Kit} from './kit.js';
import type {Frame} from './types.js';

/** Something that parts the material: a line that was drawn through it, or a point. */
export interface Touch {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  /** How far it parts, from 0 to 1. */
  amount: number;
  /** In scene pixels. */
  radius: number;
  /** What it adds to how well worn the place is. Worn places close more slowly. */
  wear: number;
}

/** Scene pixels to a cell. It holds nothing sharp. */
const CELL = 4;
/** Most touches taken in one frame. */
const MOST = 8;
/** By then all of it has closed. */
const LASTS = 34;

/**
 * GLSL to read a trail. `trail(p)` at a scene position: x is how far it is
 * parted, yz which way it was last pushed, and w how worn the place is.
 */
export const TRAIL = /* glsl */ `
uniform sampler2D u_trail;
uniform vec4 u_trailAt;
vec4 trail(vec2 p) {
  vec2 q = (p - u_trailAt.xy) / u_trailAt.zw;
  if (u_trailAt.z <= 0. || any(lessThan(q, vec2(0.))) || any(greaterThan(q, vec2(1.)))) return vec4(0.);
  return textureLod(u_trail, q, 0.);
}
`;

/**
 * A page that remembers where it was touched. What is parted closes again, with
 * a ragged edge, and takes longer where it is parted often. It keeps the part of
 * the page near the window; what scrolls far away is forgotten. Without float
 * buffers, or under reduced motion, nothing is remembered.
 */
export function createTrail(kit: Kit) {
  const {gl, program, target, drawView} = kit;
  const canHold = gl.getExtension('EXT_color_buffer_float') != null;
  const next = program(/* glsl */ `
    ${TRAIL}
    uniform float u_dt, u_time;
    uniform int u_count;
    uniform vec4 u_line[${MOST}];
    uniform vec3 u_touch[${MOST}]; // how far, how wide, how much wear
    in vec2 v_scene;
    out vec4 held;
    void main() {
      vec2 p = v_scene;
      vec2 from = p - trail(p).yz * u_dt * 34.;
      vec4 m = trail(from);
      const vec2 e = vec2(${CELL}., 0.);
      vec4 near = (trail(from + e.xy) + trail(from - e.xy) + trail(from + e.yx) + trail(from - e.yx)) * .25;
      m = mix(m, near, min(1., u_dt * 1.4));
      float ragged = .35 + 1.3 * valueNoise(p * .021 + u_time * .05);
      m.x = max(0., m.x - u_dt * ragged * mix(.085, .03, clamp(m.w, 0., 1.)));
      m.yz *= exp(-u_dt * 1.5);
      m.w = max(0., m.w - u_dt * .008);
      for (int i = 0; i < u_count; i++) {
        vec4 line = u_line[i];
        float reach = u_touch[i].y;
        vec2 along = line.zw - line.xy;
        float far = dot(along, along);
        vec2 r = p - line.xy - along * (far > 0. ? clamp(dot(p - line.xy, along) / far, 0., 1.) : 0.);
        float d = length(r) + 10. * (valueNoise(p * .05) - .5);
        float in_ = 1. - smoothstep(0., reach, d);
        m.x = max(m.x, in_ * u_touch[i].x);
        m.w = min(1., m.w + in_ * u_touch[i].z);
        vec2 aside = r / max(length(r), 1.) * smoothstep(2., reach * .6, d) * (1. - smoothstep(reach * .5, reach * 1.9, d));
        m.yz = clamp(m.yz + aside * .45 * u_touch[i].x + clamp(along * .05, -1., 1.) * in_ * .7, -2., 2.);
      }
      held = m;
    }`);
  const pair = [target(), target()];
  let at = [0, 0, 0, 0];
  let quiet = Infinity;

  return {
    /** Seconds since the last touch. */
    get quiet() { return quiet; },
    /** Whether anything is still parted. */
    get isOpen() { return quiet < LASTS; },
    /** Moves on by `dt` seconds. It draws to a buffer of its own: bind yours after. */
    update(frame: Frame, dt: number, touches: readonly Touch[]) {
      if (!canHold || frame.reducesMotion) return;
      quiet = touches.length ? 0 : quiet + dt;
      if (quiet >= LASTS) {
        at = [0, 0, 0, 0];
        return;
      }
      const {view} = frame;
      // On whole cells, so that scrolling does not smear it.
      const [x, y] = [Math.floor(view.x / CELL) * CELL, Math.floor(view.y / CELL) * CELL];
      const [across, down] = [Math.ceil(view.width / CELL) + 1, Math.ceil(view.height / CELL) + 1];
      const [now, then] = pair;
      now.resize(across, down);
      now.bind();
      gl.disable(gl.BLEND);
      // A buffer may never be read while it is drawn to, on any unit.
      next.texture('u_trail', then.textures[0], 6);
      const taken = touches.slice(-MOST);
      const lines = new Array<number>(MOST * 4).fill(0);
      const kinds = new Array<number>(MOST * 3).fill(0);
      taken.forEach((touch, i) => {
        lines.splice(i * 4, 4, touch.x0, touch.y0, touch.x1, touch.y1);
        kinds.splice(i * 3, 3, touch.amount, touch.radius, touch.wear);
      });
      next.set({u_trailAt: at, u_dt: dt, u_count: taken.length, u_line: lines, u_touch: kinds});
      drawView(next, {...frame, view: {x, y: y + down * CELL, width: across * CELL, height: -down * CELL}});
      at = [x, y, across * CELL, down * CELL];
      pair.reverse();
    },
    /** All of it closes at once, as when the scene it was drawn on is another. */
    forget() {
      quiet = Infinity;
      at = [0, 0, 0, 0];
    },
    /** Hands the trail to a program that has `TRAIL` in it. */
    lend(to: ReturnType<Kit['program']>, unit: number) {
      to.texture('u_trail', pair[1].textures[0], unit);
      to.set({u_trailAt: at});
    },
  };
}
