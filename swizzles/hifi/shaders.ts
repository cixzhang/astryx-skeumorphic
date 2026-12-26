import {SHAPE_UNIFORMS} from 'astryx-skeumorphic/scene';
import {STUDIO} from './studio.js';

const PART = /* glsl */ `
${SHAPE_UNIFORMS}
${STUDIO}
out vec4 color;
float box(vec2 shift, float grow) {
  return roundedBox(v_local - shift, u_half + grow, max(u_radii + grow * step(.01, u_radii), 0.));
}
float box(vec2 shift) { return box(shift, 0.); }
float cover(float d) { float px = .5 / u_dpr; return smoothstep(px, -px, d); }
/** Shade under a part, as premultiplied paint. */
vec4 shade(float amount) { return vec4(vec3(.05, .052, .058) * (1. - u_dark), 1.) * amount; }
void finish(vec4 paint) {
  color = paint * u_opacity;
  color.rgb += dither(v_scene) * color.a;
}
`;

/** The chassis: bead-blasted, so it scatters light evenly and stays out of the way. */
export const CHASSIS = /* glsl */ `
${STUDIO}
uniform vec3 u_ground;
uniform float u_dark, u_dpr;
in vec2 v_scene;
out vec4 color;
void main() {
  vec2 h = (vec2(-.3, -.5) * u_reach + 2. * (u_eye - v_scene)) / (2. * u_reach);
  float pool = exp(-dot(h, h) / .34);
  vec3 c = toLinear(u_ground) * mix(.9 + .15 * pool, .72 + .62 * pool, u_dark);
  float bead = hash(floor(v_scene * u_dpr)) - .5;
  c *= 1. + bead * mix(.022, .05, u_dark);
  color = vec4(toSrgb(c) + dither(v_scene), 1.);
}`;

/** A card: a thick brushed plate with its edge turned over. */
export const PLATE = /* glsl */ `
${PART}
uniform vec2 u_tilt;  // no two plates lie quite flat
uniform float u_sunk; // pushed home, level with the chassis
void main() {
  float d = box(vec2(0.));
  vec3 dye = toLinear(u_color.rgb);
  float grain = grainAt(v_scene + u_id * vec2(173., 61.), u_dpr);
  vec3 face = brushed(dye, v_scene, u_tilt, grain, u_dark) * (1. - .07 * u_sunk);
  if (d < -7.) { finish(vec4(toSrgb(face), 1.)); return; }

  float up = 1. - u_sunk;
  float contact = softShadow(box(vec2(0., .5 + .9 * up)), 1.6) * .34;
  float under = softShadow(box(vec2(.4, 4.) * up), 8. * up + 1.) * .17 * up;
  float dim = 1. - (1. - contact) * (1. - under);
  vec4 paint = shade(mix(dim, min(dim * 1.9, .9), u_dark));
  // Pushed home, it leaves the gap it slid through.
  paint = lay(paint, gap(.5 + .5 * v_local.y / u_half.y, u_dark), cover(d - 1.) * u_sunk);

  vec2 n = roundedBoxNormal(v_local, u_half, u_radii);
  vec3 edge = bevel(dye, v_scene, n * .8, u_dark);
  face = mix(face, edge, smoothstep(-1.5, -.7, d) * (1. - .55 * u_sunk));
  face *= 1. - u_sunk * .3 * softShadow(-box(vec2(0., 1.5)), 3.5);
  finish(lay(paint, face, cover(d)));
}`;

/** A pocket milled into the surface: a tray, or the track of a selector. */
export const POCKET = /* glsl */ `
${PART}
void main() {
  float d = box(vec2(0.));
  vec3 dye = toLinear(u_color.rgb);
  vec2 h = (vec2(-.3, -.5) * u_reach + 2. * (u_eye - v_scene)) / (2. * u_reach);
  float pool = exp(-dot(h, h) / .34);
  vec3 floor_ = dye * mix(.92 + .12 * pool, .8 + .5 * pool, u_dark);
  float deep = clamp(min(u_half.x, u_half.y) * .1, 1.4, 2.4);
  float dim = softShadow(-box(vec2(.3, deep)), deep * 1.7) * mix(.3, .6, u_dark);
  dim += softShadow(-d, 1.2) * mix(.14, .4, u_dark);
  floor_ *= 1. - dim;
  vec2 n = roundedBoxNormal(v_local, u_half, u_radii);
  // The rim is broken all round, and leans inward.
  vec3 lip = bevel(toLinear(u_parentColor.rgb), v_scene, -n * .7, u_dark);
  vec4 paint = lay(vec4(0.), lip, cover(d - .9));
  finish(lay(paint, floor_, cover(d)));
}`;

/** A display: a lit face under a sheet of glass, set in a tight cut-out. */
export const WINDOW = /* glsl */ `
${PART}
uniform float u_lamp;   // how far the bulb is turned up
uniform float u_glow;   // 1 for a small lamp, which is lit right through
void main() {
  float d = box(vec2(0.));
  vec2 n = roundedBoxNormal(v_local, u_half, u_radii);
  vec3 lip = bevel(toLinear(u_parentColor.rgb), v_scene, -n * .75, u_dark);
  vec4 paint = lay(vec4(0.), lip, cover(d - 1.) * (1. - .5 * u_disabled));

  // The face, lit from behind its lower edge.
  vec2 q = v_local / u_half;
  vec3 face = toLinear(u_color.rgb);
  float bulb = exp(-1.1 * q.x * q.x) * (.62 + .38 * smoothstep(-1., 1., q.y));
  vec3 readout = face * mix(.93 + .1 * bulb, 1., u_dark) + BULB * u_dark * bulb * .012;
  readout *= mix(1. + .05 * u_lamp, 1. + .9 * u_lamp * bulb, u_dark);
  float centre = exp(-dot(q, q) * 1.2);
  vec3 lens = face * (.72 + .55 * centre) + vec3(1., .5, .2) * .16 * centre * centre;
  vec3 c = mix(readout, lens, u_glow);
  // The plate is thicker than the glass, and shades its top edge.
  float dim = softShadow(-box(vec2(.4, 1.8)), 3.) * mix(.42, .6, u_dark) * (1. - .6 * u_glow);
  // It meets the metal in a hairline of dark.
  dim = 1. - (1. - dim) * (1. - smoothstep(-1.3, -.2, d) * mix(.42, .6, u_dark));
  c *= 1. - dim;
  // The softbox again, sharp this time, because glass does not scatter.
  float slant = (v_scene.x - u_eye.x) / u_reach + v_local.y / u_reach * .55 + .3;
  float pane = smoothstep(-.02, .01, slant) * smoothstep(.27, .2, slant);
  c += pane * mix(.02, .0025, u_dark) * (1. - u_glow) * (.6 - q.y * .4);
  c = mix(c, toLinear(u_parentColor.rgb) * .9, u_disabled * .5);
  finish(lay(paint, c, cover(d)));
}`;

/** A slot sawn through the plate, with whatever is lit inside it. */
export const SLOT = /* glsl */ `
${PART}
uniform float u_kind;   // 0 fader slot, 1 LED ladder, 2 switch
uniform vec2 u_span;    // the filled length, from the centre
uniform vec3 u_lit;     // sRGB
uniform vec3 u_peak;
void main() {
  bool isTall = u_half.y > u_half.x;
  vec2 p = isTall ? vec2(-v_local.y, v_local.x) : v_local;
  vec2 size = isTall ? u_half.yx : u_half;
  float narrow = u_kind < .5 ? size.y - 2.5 : 0.;
  float r = u_kind < .5 ? size.y - narrow : u_radii.x;
  vec2 inner = size - vec2(0., narrow);
  float d = roundedBox(v_local, isTall ? inner.yx : inner, vec4(r));
  vec2 n = roundedBoxNormal(v_local, isTall ? inner.yx : inner, vec4(r));
  vec3 lip = bevel(toLinear(u_parentColor.rgb), v_scene, -n * .8, u_dark);
  vec4 paint = lay(vec4(0.), lip, cover(d - 1.1));
  vec3 c = mix(gap(.12 + .1 * v_local.y / size.y, 0.), VOID, u_dark);
  vec3 lit = toLinear(u_lit);

  if (u_kind < .5) {
    // A light pipe laid in the slot, as far as the cap.
    float along = min(p.x - u_span.x, u_span.y - p.x);
    float pipe = smoothstep(2.05, 1.35, abs(p.y)) * smoothstep(-.6, .6, along);
    vec3 glass = lit * (.62 + .38 * exp(-p.y * p.y * 1.2)) + .12 * exp(-p.y * p.y * 3.);
    c = mix(c, glass, pipe);
  } else if (u_kind < 1.5) {
    // Bars behind smoked glass. The last one lit is the peak.
    float room = 2. * size.x - 5.;
    float pitch = room / max(1., floor(room / 5.5 + .5));
    float at = p.x + size.x - 2.5;
    float i = floor(at / pitch);
    float mid = abs(fract(at / pitch) - .5) * pitch;
    float bar = smoothstep(pitch * .5 - .75 + .35, pitch * .5 - .75 - .35, mid) * smoothstep(size.y - 2.1, size.y - 2.8, abs(p.y));
    bar *= step(0., at) * step(at, room);
    float end = (u_span.y + size.x) / (2. * size.x) * room;
    // Each is either lit or not. Anything above nothing lights the first.
    float count = end < .5 ? 0. : max(1., floor(end / pitch + .5));
    float on = step(i + .5, count);
    float isPeak = on * step(count - 1.5, i);
    vec3 lamp = mix(lit, toLinear(u_peak), isPeak);
    c += bar * mix(vec3(.016, .015, .014), lamp * (.8 + .2 * smoothstep(size.y, 0., abs(p.y))), on);
    c += lit * .035 * smoothstep(end + 3., end - 3., at) * step(0., end - .5);
  } else {
    vec3 lamp = toLinear(u_lit);
    float glow = .72 + .5 * exp(-p.y * p.y / (size.y * size.y * .4));
    c = mix(c, lamp * glow, u_on);
  }
  float dim = softShadow(-roundedBox(v_local - vec2(.3, u_kind < 1.5 ? .8 : 2.2), isTall ? inner.yx : inner, vec4(r)), u_kind < 1.5 ? 1.4 : 4.);
  c *= 1. - dim * (u_kind < 1.5 ? .35 : .5);
  c = mix(c, toLinear(u_parentColor.rgb) * .55, u_disabled * .5);
  finish(lay(paint, c, cover(d)));
}`;

/** The cut-out a cap stands in. It stays put while the cap moves. */
export const SEAT = /* glsl */ `
${PART}
uniform float u_travel;
uniform vec2 u_joined; // 1 where another cap stands right beside it
const float GAP = 1.;
void main() {
  vec2 grow = vec2(GAP, GAP + u_travel * .5);
  vec2 p = v_local - vec2(0., u_travel * .5);
  if (u_joined.x > .5) p.x = max(p.x, 0.);
  if (u_joined.y > .5) p.x = min(p.x, 0.);
  vec4 r = u_radii + GAP * step(.01, u_radii);
  float d = roundedBox(p, u_half + grow, r);
  vec2 n = roundedBoxNormal(p, u_half + grow, r);
  vec3 lip = bevel(toLinear(u_parentColor.rgb), v_scene, -n * .75, u_dark);
  float within = step(-u_half.x - GAP * 2.5 * (1. - u_joined.x), v_local.x) * step(v_local.x, u_half.x + GAP * 2.5 * (1. - u_joined.y));
  vec4 paint = lay(vec4(0.), lip, cover(d - .9) * .9);
  paint = lay(paint, gap(smoothstep(-.2, 1., p.y / u_half.y), u_dark), cover(d));
  // One that cannot be pressed sits flush, in a hairline.
  vec4 flush_ = shade(exp(-d * d * 1.6) * .28) * within;
  finish(mix(paint * within, flush_, u_disabled));
}`;

/** A cap: machined, or moulded where the theme gives it a colour. */
export const CAP = /* glsl */ `
${PART}
uniform float u_up;      // what is left of its travel, in pixels
uniform float u_isLoose; // rides in a pocket instead of a cut-out
uniform vec2 u_joined;
uniform float u_hasLamp;
uniform vec3 u_lit;
float cap(vec2 shift) {
  vec2 half_ = u_half - vec2(.5 * (u_joined.x + u_joined.y), 0.) * .8;
  vec2 p = v_local - shift - vec2(.4 * (u_joined.x - u_joined.y), 0.);
  return roundedBox(p, half_, u_radii);
}
void main() {
  float d = cap(vec2(0.));
  vec3 dye = toLinear(u_color.rgb);
  dye = mix(dye, toLinear(u_parentColor.rgb), .8 * u_disabled);
  float stands = u_up + .6 * u_isLoose;
  // It throws its shade past the cut-out, onto the plate.
  float dim = softShadow(cap(vec2(.3, stands * 1.6 + .6)), stands * 1.7 + .8) * .34 * smoothstep(0., 1., stands);
  vec4 paint = shade(mix(dim, min(dim * 1.8, .9), u_dark));
  paint = paint * mix(1., step(-u_half.x - .5, v_local.x), u_joined.x);
  paint = paint * mix(1., step(v_local.x, u_half.x + .5), u_joined.y);

  // The front of the cap, seen below its face for as long as it stands up.
  float wall = cover(min(cap(vec2(0., stands)), cap(vec2(0., stands * .5))));
  float depth = clamp((d) / max(stands, .5), 0., 1.);
  paint = lay(paint, dye * mix(.42, .26, depth) + u_dark * .004, wall * smoothstep(0., .4, stands));

  float grain = grainAt(v_scene + u_id * vec2(311., 97.), u_dpr);
  // A very slight crown, top to bottom.
  vec2 q = v_local / u_half;
  vec3 face = brushed(dye, v_scene, vec2(.0), grain, u_dark);
  face *= 1. - q.y * mix(.055, .2, gloss(dye));
  face += gloss(dye) * vec3(.005) * (1. - q.y);
  vec2 n = roundedBoxNormal(v_local - vec2(.4 * (u_joined.x - u_joined.y), 0.), u_half - vec2(.4 * (u_joined.x + u_joined.y), 0.), u_radii);
  vec3 edge = bevel(dye, v_scene, n * .85, u_dark);
  face = mix(face, edge, smoothstep(-1.45, -.75, d) * (1. - .7 * u_disabled));
  face *= 1. + mix(.035, .28, u_dark) * u_hover * (1. - u_press);
  // Home, it is level with the plate, whose edge now shades it.
  float sunk = u_press * (1. - u_isLoose);
  face *= 1. - sunk * (.07 + .3 * softShadow(-cap(vec2(.2, 1.4)), 3.4));

  // A lamp let into the cap, for one that latches.
  if (u_hasLamp > .5) {
    vec2 at = v_local - vec2(u_half.x - 6.5, 6.5 - u_half.y);
    float bead = length(at) - 2.2;
    float glow = exp(-max(bead, 0.) * max(bead, 0.) / 16.) * u_on;
    face += toLinear(u_lit) * glow * mix(.1, .14, u_dark);
    face = mix(face, bevel(dye, v_scene, -normalize(at + .001) * .8, u_dark), cover(bead - .9) * .8);
    vec3 off_ = mix(vec3(.075), vec3(.004), u_dark);
    vec3 lens = mix(off_, toLinear(u_lit) * 1.25 + vec3(.6, .3, .16) * exp(-dot(at, at) * .8), u_on);
    face = mix(face, lens, cover(bead));
  }
  finish(lay(paint, face, cover(d)));
}`;

/** A fader cap: two shoulders, a hollow for the finger and a line to read it by. */
export const FADER = /* glsl */ `
${PART}
uniform vec3 u_lit;
void main() {
  bool isTall = u_half.x > u_half.y * 1.05;
  vec2 p = isTall ? v_local.yx : v_local;
  vec2 size = isTall ? u_half.yx : u_half;
  float d = box(vec2(0.));
  vec3 dye = toLinear(u_color.rgb);
  float high = 1. - .3 * u_press;
  float contact = softShadow(box(vec2(.2, 1.4)), 2.) * .42;
  float throw_ = softShadow(box(vec2(.8, 5.5) * high, -1.), 8. * high) * .34;
  float dim = 1. - (1. - contact) * (1. - throw_);
  vec4 paint = shade(mix(dim, min(dim * 1.6, .92), u_dark));

  // Its profile across the travel, as a slope.
  float t = p.x / size.x;
  float a = abs(t);
  float lean = mix(.0, .85, smoothstep(.66, .8, a)) - .5 * smoothstep(.0, .6, a) * smoothstep(.7, .58, a);
  float slope = lean * sign(t);
  vec2 s = isTall ? vec2(0., slope) : vec2(slope, 0.);
  float grain = grainAt(isTall ? v_scene.yx : v_scene.yx, u_dpr);
  // Across the grain, a lean to the left meets the softbox and to the right the floor.
  float room = 1. + (isTall ? -slope * .55 : -slope * .42);
  vec3 face = dye * room * (.96 - .1 * v_local.y / u_half.y) * (1. + grain * .02);
  face *= 1. + .1 * exp(-pow((a - .64) / .05, 2.));
  vec2 n = roundedBoxNormal(v_local, u_half, u_radii);
  vec3 edge = bevel(dye * .95, v_scene, n * .8, 0.);
  face = mix(face, edge, smoothstep(-1.4, -.7, d) * .85);
  // The line, filled with paint, in a groove of its own.
  float line = abs(p.x);
  face *= 1. - .35 * smoothstep(1.7, 1.1, line) * smoothstep(-.6, -1.4, d);
  face = mix(face, toLinear(u_lit) * (1. + .25 * max(u_press, u_hover)), smoothstep(1.15, .75, line) * smoothstep(-.8, -1.4, d));
  face *= 1. + .03 * u_hover;
  face = mix(face, toLinear(u_parentColor.rgb), .5 * u_disabled);
  finish(lay(paint, face, cover(d)));
}`;

/**
 * Turned on a lathe, so the scratches are rings. Light then shows as a fan
 * either side of the centre, lying along the way it comes from.
 */
export const DISC = /* glsl */ `
${PART}
float fan(vec2 along, vec2 lamp, float width) {
  float across = dot(vec2(-along.y, along.x), lamp);
  return exp(-across * across / (width * width));
}
void main() {
  float d = box(vec2(0.));
  vec3 dye = toLinear(u_color.rgb);
  float contact = softShadow(box(vec2(.2, 1.)), 1.6) * .5;
  float throw_ = softShadow(box(vec2(.5, 3.), -.5), 5.) * .34;
  float dim = 1. - (1. - contact) * (1. - throw_);
  vec4 paint = shade(mix(dim, min(dim * 1.5, .92), u_dark));
  float r = length(v_local);
  vec2 along = v_local / max(r, .001);
  float sway = clamp((u_eye.x - v_scene.x) / u_reach, -1., 1.) * .5;
  float rings = valueNoise(vec2(r * 2.6, u_id)) - .5;
  float s = .72 * fan(along, normalize(vec2(-.6 + sway, -.8)), .5 + rings * .12)
          + .16 * fan(along, normalize(vec2(.86, -.5 + sway)), .3);
  // At the very centre the rings are too tight to tell apart.
  s = mix(.4, s, smoothstep(0., 4., r));
  vec3 face = dye * (.7 + .5 * s) * (1. + rings * .05);
  vec2 n = v_local / max(r, .001);
  face = mix(face, bevel(dye, v_scene, n * .8, 0.), smoothstep(-1.5, -.8, d) * .9);
  face *= 1. + .04 * u_hover - .06 * u_press;
  face = mix(face, toLinear(u_parentColor.rgb), .45 * u_disabled);
  finish(lay(paint, face, cover(d)));
}`;
