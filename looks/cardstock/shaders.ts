import {SHAPE_UNIFORMS} from 'astryx-skeuomorphic/scene';
import {LIGHT} from './light.js';

/** A card, one sheet thick. */
export const SHEET = /* glsl */ `
    ${SHAPE_UNIFORMS}
    ${LIGHT}
    uniform float u_veined, u_seed;
    /**
     * Long strands of bark laid into coloured paper as it was made: soft, thin
     * and close to its own tone. Each grid cell holds one, reaching into the next.
     */
    float strands(vec2 p) {
      const float CELL = 118.;
      vec2 cell = floor(p / CELL);
      float sum = 0.;
      for (int i = 0; i < 9; i++) {
        vec2 at = cell + vec2(i % 3 - 1, i / 3 - 1);
        vec2 key = at + u_seed * 1.37;
        float a = hash(key), b = hash(key + 31.7), c = hash(key + 67.1);
        vec2 q = p - (at + vec2(a, b)) * CELL;
        float turn = (c - .5) * 2.6 + .5;
        q = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * q;
        float bend = 9. * sin(q.x * .021 + a * 6.) + 4. * sin(q.x * .057 + b * 6.);
        float slope = .19 * cos(q.x * .021 + a * 6.) + .23 * cos(q.x * .057 + b * 6.);
        float off = abs(q.y - bend) / sqrt(1. + slope * slope);
        float width = mix(.45, .95, b) * (.75 + .25 * sin(q.x * .11 + c * 9.));
        float ends = smoothstep(112., 50., abs(q.x));
        float strand = exp(-off * off / (width * width)) + .3 * exp(-off * off / 9.);
        sum += strand * ends * (c < .68 ? 1. : -.75) * mix(.5, 1., a);
      }
      return clamp(sum, -1.2, 1.2);
    }
    out vec4 color;
    float box(vec2 shift) { return roundedBox(v_local - shift, u_half, u_radii); }
    void main() {
      vec2 fall = away(v_scene, u_dark);
      float lift = (1. + .5 * u_hover) * (1. - .7 * max(u_press, u_on));

      float d = box(vec2(0.));
      float px = .5 / u_dpr;
      float inside = smoothstep(px, -px, d);
      float vein = u_veined > .5 && d < 1. ? strands(v_local + u_half) * mix(.03, .075, u_dark) : 0.;
      // Most of a card is plain face, with every edge out of reach.
      if (d < -12. && u_color.a > .99) {
        vec3 plain = u_color.rgb * daylight(v_scene, u_dark);
        plain *= 1. + vein;
        color = vec4(plain + dither(v_scene), 1.) * u_opacity;
        return;
      }

      // It lies on the page, one sheet thick, and throws no more shade than that.
      float line = exp(-d * d * 1.6) * .075;
      float touching = softShadow(box(fall * 1.1 * lift), 1.3) * .2;
      float near = softShadow(box(fall * 1.7 * lift), 3.2 * lift) * .085;
      float shade = 1. - (1. - line) * (1. - touching) * (1. - near);
      shade = mix(shade, min(shade * 2.1, .8), u_dark);
      vec4 paint = vec4(SHADE * mix(1., .1, u_dark), 1.) * shade;

      // The cut edge: the thickness of the board, seen where it faces us.
      vec2 thick = fall * .8;
      float wall = smoothstep(px, -px, min(box(thick), box(thick * .5)));
      vec3 lit = daylight(v_scene, u_dark);
      vec3 core = u_color.rgb * mix(vec3(.89, .885, .88), vec3(.62), u_dark) * lit;
      paint = lay(paint, core, wall);

      vec3 face = u_color.rgb * lit * (1. + vein);
      vec2 n = roundedBoxNormal(v_local, u_half, u_radii);
      float rim = smoothstep(-1.8, 0., d) * dot(n, -fall);
      face *= 1. + rim * mix(.022, .16, u_dark);
      paint = lay(paint, face, inside * u_color.a);
      color = paint * u_opacity;
      color.rgb += dither(v_scene) * color.a;
    }`;

/** A button cut from thicker board, standing on its foot. */
export const KEY = /* glsl */ `
    ${SHAPE_UNIFORMS}
    ${LIGHT}
    uniform float u_height; // what is left of its travel, in pixels
    uniform float u_full;
    out vec4 color;
    // Keys joined in a row are one board: a square side has a neighbour, so
    // there it has no edge to round off and no shadow to cast.
    bool hasLeft() { return u_radii.x + u_radii.w < .5; }
    bool hasRight() { return u_radii.y + u_radii.z < .5; }
    float box(vec2 shift) {
      vec2 p = v_local - shift;
      if (hasLeft()) p.x = max(p.x, 0.);
      if (hasRight()) p.x = min(p.x, 0.);
      return roundedBox(p, u_half, u_radii);
    }
    void main() {
      vec2 fall = away(v_scene, u_dark);
      float up = max(u_height, 0.);
      float px = .5 / u_dpr;
      float down = u_press * (1. - u_disabled);
      float d = box(vec2(0.));
      // The foot stays where it is while the face comes down to it.
      vec2 foot = vec2(0., up * .4);
      float df = box(foot);
      float raised = up / max(u_full, .01);

      float line = exp(-df * df * 1.6) * .1;
      float touching = softShadow(box(foot + fall * (.5 + .3 * up)), 1.3) * .2;
      float near = softShadow(box(foot + fall * (.5 + .6 * up)), 1.2 + up) * .1 * raised;
      float shade = 1. - (1. - line) * (1. - touching) * (1. - near);
      shade *= 1. - .6 * u_disabled;
      shade = mix(shade, min(shade * 2.1, .85), u_dark);
      vec4 paint = vec4(SHADE * mix(1., .1, u_dark), 1.) * shade;

      vec3 lit = daylight(v_scene, u_dark);
      vec3 board = u_color.rgb * lit;
      // The cut side: the same paper all through, turned away from the light.
      float wall = smoothstep(px, -px, min(df, box(foot * .5)));
      paint = lay(paint, board * mix(vec3(.87, .865, .86), vec3(.6), u_dark), wall);

      vec2 q = vec2((hasLeft() && v_local.x < 0.) || (hasRight() && v_local.x > 0.) ? 0. : v_local.x, v_local.y);
      vec2 n = roundedBoxNormal(q, u_half, u_radii);
      vec3 face = board * (1. + .012 * u_hover);
      face *= 1. + smoothstep(-1.1, 0., d) * dot(n, -fall) * mix(.03, .34, u_dark);
      // Flat against the page it gives up its light, and only the cut shows.
      float sunk = softShadow(-box(fall * 1.3), 2.6);
      face *= 1. - down * (.03 + .1 * sunk);
      // Loading, a low wave runs along under the sheet: its near side in the light, its far side out of it.
      float wave = simmerAt() * 1.3;
      face *= 1. - u_busy.x * wave * exp(-wave * wave) * mix(.75, .26, smoothstep(.1, .5, u_color.g));
      paint = lay(paint, face, smoothstep(px, -px, d) * u_color.a);
      // Scored, not cut: a soft crease where two of them meet.
      float seam = min(hasLeft() ? v_local.x + u_half.x : 9., hasRight() ? u_half.x - v_local.x : 9.);
      paint.rgb *= 1. - .09 * exp(-seam * seam * .9) * paint.a;
      paint *= step(0., seam);
      color = paint * u_opacity;
      color.rgb += dither(v_scene) * color.a;
    }`;

/**
 * Paper tape laid over a slot, wider than it, so both edges lie on the sheet
 * above. Its ends have the teeth of the cutter it was torn on, and the slot
 * shows through a little.
 */
export const TAPE = /* glsl */ `
    ${SHAPE_UNIFORMS}
    ${LIGHT}
    uniform float u_slot; // half the slot's height
    out vec4 color;
    float tape(vec2 p) {
      float bite = min(2.2, u_half.x * .4);
      float teeth = abs(fract((p.y + u_half.y) / (u_half.y * 2.) * 5.) - .5) * 2. * bite;
      return max(abs(p.y) - u_half.y, (abs(p.x) - u_half.x + teeth) * .85);
    }
    void main() {
      vec2 fall = away(v_scene, u_dark);
      float px = .5 / u_dpr;
      float d = tape(v_local);
      float touching = softShadow(tape(v_local - fall * .7), 1.1) * .26;
      float near = softShadow(tape(v_local - fall * 1.3), 2.6) * .10;
      float shade = 1. - (1. - touching) * (1. - near);
      shade = mix(shade, min(shade * 2.1, .8), u_dark);
      vec4 paint = vec4(SHADE * mix(1., .1, u_dark), 1.) * shade;
      vec3 face = u_color.rgb * daylight(v_scene, u_dark);
      // Long fibres, and a stripe printed the other way.
      face *= 1. + (valueNoise(vec2(v_local.x * .09 + u_id, v_local.y * 1.1)) - .5) * .07;
      float stripe = abs(fract((v_local.x + u_half.x + v_local.y * .6) / 9.) - .5) * 9.;
      face = mix(face, mix(vec3(1.), vec3(.2), u_dark), smoothstep(1.2 + px, 1.2 - px, stripe) * .13);
      // It bridges the slot: there is a dip where nothing holds it up.
      float over = abs(v_local.y) - u_slot;
      face *= 1. - .05 * smoothstep(.8, -.8, over);
      face *= 1. + exp(-over * over * 1.6) * -sign(v_local.y) * mix(.05, .07, u_dark);
      // The cut edge catches the light on the side towards it.
      face *= 1. + smoothstep(-1.1, 0., d) * mix(.10, .16, u_dark) * (v_local.y < 0. ? 1. : -.7);
      paint = lay(paint, face, smoothstep(px, -px, d) * .96);
      color = paint * u_opacity;
      color.rgb += dither(v_scene) * color.a;
    }`;

/** A window cut in card, with tracing paper behind it and a light behind that. */
export const LANTERN = /* glsl */ `
    ${SHAPE_UNIFORMS}
    ${LIGHT}
    uniform float u_height, u_power;
    uniform float u_frame; // how wide the card round the window is
    uniform vec3 u_paper;
    out vec4 color;
    float box(vec2 shift) { return roundedBox(v_local - shift, u_half, u_radii); }
    void main() {
      vec2 fall = away(v_scene, u_dark);
      float up = max(u_height, 0.), px = .5 / u_dpr;
      float d = box(vec2(0.));
      vec2 foot = vec2(0., up * .4);
      float df = box(foot);
      float line = exp(-df * df * 1.6) * .1;
      float touching = softShadow(box(foot + fall * (.5 + .3 * up)), 1.3) * .2;
      float near = softShadow(box(foot + fall * (.5 + .6 * up)), 1.2 + up) * .1;
      float shade = 1. - (1. - line) * (1. - touching) * (1. - near);
      shade = mix(shade, min(shade * 2.1, .85), u_dark);
      vec4 paint = vec4(SHADE * mix(1., .1, u_dark), 1.) * shade;

      // The light is a soft round one, behind the middle.
      float small = min(u_half.x, u_half.y);
      vec2 r = v_local / (u_half + vec2(min(small, 40.)) * .5);
      float g = exp(-dot(r, r) * mix(1.9, 1.35, u_dark)) * (1. + .12 * u_hover - .18 * u_press) * (1. - .8 * u_disabled);
      float power = clamp(pow(u_power, .6), .25, 1.5);
      // Tracing paper is cloudy.
      float cloudy = (valueNoise(v_scene * .045 + u_id * 5.1) - .5) * .7 + (valueNoise(v_scene * .16 + u_id) - .5) * .3;
      // It has a few short hairs of pulp, each lying its own way.
      float fibre = 0.;
      vec2 cell = floor(v_scene / 26.);
      for (int i = 0; i < 9; i++) {
        vec2 at = cell + vec2(i % 3 - 1, i / 3 - 1);
        float a = hash(at + 3.1), b = hash(at + 41.7), c = hash(at + 77.3);
        vec2 q = v_scene - (at + vec2(a, b)) * 26.;
        q = mat2(cos(c * 6.3), -sin(c * 6.3), sin(c * 6.3), cos(c * 6.3)) * q;
        fibre -= exp(-pow((q.y - .02 * q.x * q.x * (a - .5)) / .55, 2.)) * smoothstep(12., 4., abs(q.x)) * step(.35, b);
      }
      vec3 tone = u_color.rgb;
      // Pale words lie on a dark colour, so less light gets through that.
      float clear_ = smoothstep(.45, .72, dot(tone, vec3(.3, .59, .11)));
      vec3 dim = tone * mix(.975, .62, u_dark * clear_);
      vec3 hot = mix(tone, mix(vec3(1., .985, .94), vec3(1., .93, .78), u_dark), mix(.78, .58, u_dark) * mix(.16, 1., clear_)) * mix(1.02, 1.05, u_dark);
      vec3 vellum = mix(dim, hot, clamp(g * power, 0., 1.)) * (1. + cloudy * mix(.05, .13, u_dark) + fibre * mix(.022, .045, u_dark));

      vec2 n = roundedBoxNormal(v_local, u_half, u_radii);
      float dw = d + u_frame;
      float hole = smoothstep(px, -px, dw);
      float cast_ = softShadow(-(box(fall * 1.4) + u_frame), 1.8) * mix(.16, .34, u_dark);
      vec3 face = vellum * (1. - cast_);
      vec3 board = u_paper * daylight(v_scene, u_dark);
      board *= 1. + smoothstep(-1.1, 0., d) * dot(n, -fall) * mix(.03, .34, u_dark);
      // The cut side takes the light of what is behind it.
      float cut_ = exp(-pow((dw - .1) / .8, 2.));
      board = mix(board, hot, cut_ * mix(.45, .55, u_dark));
      face = mix(board, face, hole);
      float wall = smoothstep(px, -px, min(df, box(foot * .5)));
      vec3 side = u_paper * daylight(v_scene, u_dark) * mix(vec3(.87, .865, .86), vec3(.6), u_dark);
      paint = lay(paint, side, wall);
      paint = lay(paint, face, smoothstep(px, -px, d));
      color = paint * u_opacity;
      color.rgb += dither(v_scene) * color.a;
    }`;
