import {SHAPE_UNIFORMS} from 'astryx-skeuomorphic/scene';

/**
 * Everything is painted twice over: its pigment into one buffer and how high
 * the paint stands, in CSS pixels, into another. LIGHT then lights the lot at
 * once, so every ridge, edge and shadow agrees about where the lamp is.
 */
const PAINT = /* glsl */ `
layout(location = 0) out vec4 pigment;
layout(location = 1) out vec4 relief; // height, oil
/** Lays paint of this colour with its surface at this height. */
void lay(vec3 c, float height, float oil, float cover) {
  pigment = vec4(clamp(c, 0., 1.), 1.) * cover;
  relief = vec4(height, oil, 0., 1.) * cover;
}
`;

const HAND = /* glsl */ `
/** Bristle marks along x, about -.5 to .5: fine ridges on broader ones. */
float bristles(vec2 p, float seed) {
  p.y += 2.2 * (valueNoise(vec2(p.x * .017, seed)) - .5);
  float fine = valueNoise(vec2(p.x * .013 + seed, p.y * .52));
  float broad = valueNoise(vec2(p.x * .008 - seed, p.y * .2 + 7.));
  return fine * .5 + broad * .6 - .55;
}
/** Two pigments of one colour, half mixed: amount runs from 0 to 1. */
vec3 mixed(vec3 c, float amount, float much) {
  vec3 l = c * c;
  float body = dot(l, vec3(.3, .5, .2));
  vec3 warm = l * vec3(1.22, .98, .78) + body * vec3(.10, .02, .03) + vec3(.030, .012, .016);
  vec3 cool = l * vec3(.80, 1.03, 1.16) + vec3(-.004, .024, .040);
  return sqrt(mix(l, mix(cool, warm, amount), much));
}
/** Linen, 0 to 1: uneven threads going over and under, some slack, some fat. */
float weave(vec2 p) {
  p += 2.6 * vec2(valueNoise(p.yx * vec2(.035, .012)), valueNoise(p.yx * vec2(.012, .035) + 40.));
  vec2 q = p / vec2(3.1, 3.5);
  vec2 cell = floor(q), f = fract(q);
  vec2 fat = vec2(hash(vec2(cell.x, 3.)), hash(vec2(7., cell.y)));
  float over = mod(cell.x + cell.y, 2.);
  vec2 round_ = 1. - pow(abs(2. * f - 1.), mix(vec2(1.6), vec2(3.2), fat));
  vec2 bulge = .5 - .5 * cos(6.28318 * f.yx);
  float warp = round_.x * (over > .5 ? .6 + .4 * bulge.x : .3) * (.6 + .5 * fat.x);
  float weft = round_.y * (over > .5 ? .3 : .6 + .4 * bulge.y) * (.6 + .5 * fat.y);
  return max(warp, weft);
}
/**
 * How much of a stroke is left on the canvas, 0 to 1, this many pixels before
 * its end. It runs out bristle by bristle, and last on top of the threads.
 */
float dry(vec2 p, float left, float reach, float threads, float seed) {
  float wet = left / max(reach, .01);
  if (wet > 1.) return 1.;
  // Clumps of bristles give out together, and single hairs among them.
  float hair = valueNoise(vec2(p.x * .006 + seed, p.y * .11)) * .26 + valueNoise(vec2(p.x * .009 + seed, p.y * .55)) * .42 + valueNoise(vec2(p.x * .014, p.y * 1.3) + seed) * .44;
  return smoothstep(-.12, .20, wet * 1.05 + .20 - hair * 1.12 - .34 * (1. - threads) * (1. - wet));
}
`;

const SHAPE = /* glsl */ `
${SHAPE_UNIFORMS}
${PAINT}
${HAND}
uniform float u_base; // the surface it lies on
uniform float u_high; // how thick it is, or how deep
float box(vec2 p) { return roundedBox(p, u_half, u_radii); }
`;

/** Primed canvas, with a stain or two of thinned paint that soaked in. */
export const GROUND = /* glsl */ `
${PAINT}
${HAND}
uniform vec3 u_ground, u_a, u_b;
uniform float u_dark;
in vec2 v_scene;
void main() {
  float threads = weave(v_scene);
  vec2 q = mat2(.93, .36, -.36, .93) * v_scene;
  float one = smoothstep(.56, .86, valueNoise(q * vec2(.0017, .0034) + 4.));
  float two = smoothstep(.58, .88, valueNoise(q * vec2(.0021, .0040) + 31.));
  vec3 c = mix(mix(u_ground, u_a, one * .42), u_b, two * .42);
  // Threads were not all spun alike.
  float slub = valueNoise(v_scene * vec2(.02, .30)) + valueNoise(v_scene * vec2(.30, .02) + 9.) - 1.;
  c *= 1. + (threads - .6) * mix(.035, .10, u_dark) + slub * mix(.008, .022, u_dark);
  lay(c, threads * mix(.24, .30, u_dark), .04, 1.);
}`;

/** A card: a few wide, thin swipes, one under the other, let out at the ends. */
export const SLAB = /* glsl */ `
${SHAPE}
uniform vec3 u_accent;
void main() {
  float seed = fract(u_id * .618) * 50.;
  float threads = weave(v_scene);
  vec2 p = v_local;
  p.y += 3. * (valueNoise(vec2(p.x * .006, seed)) - .5);
  // Which swipe this is, and which way it went.
  float many = max(1., floor(u_half.y * 2. / 104. + .5));
  float row = (p.y / u_half.y * .5 + .5) * many;
  float n = clamp(floor(row), 0., many - 1.);
  float way = hash(vec2(n, seed)) > .35 ? 1. : -1.;
  float mark = seed + n * 7.3;
  float hair = bristles(p, mark);

  // Where the brush leaves there is no edge, only paint running out.
  float d = box(vec2(way * min(v_local.x * way, 0.), v_local.y));
  float slow = valueNoise(v_local * .024 + seed);
  d += (slow - .5) * 1.6 + hair * 1.1;
  // It thins out over the margin, before it comes to any words.
  float reach = min(24., u_half.x * .2);
  float belly = abs(2. * fract(row) - 1.);
  float left = u_half.x + 10. - p.x * way - 3. * belly * belly * belly - 2. * hash(vec2(n, mark));
  float cover = dry(p, left, reach, threads, mark);
  // Down to nothing at its end, so it lies on the canvas and is no torn sheet.
  float wet = smoothstep(0., 1.1, left / reach) * smoothstep(-1., 7., u_half.y - abs(v_local.y));
  // The start and the long sides are only a little uneven.
  float side = u_half.y - abs(v_local.y);
  cover *= dry(p + 60., side + 2.2, 5.5, threads, seed);
  cover *= dry(p.yx + 20., u_half.x + p.x * way + 2.5, 5., threads, seed + 3.);
  cover *= smoothstep(.6, -.6, d * u_dpr);

  float streak = valueNoise(vec2(p.x * .004 + mark, p.y * .045));
  float calm = smoothstep(0., -22., box(v_local));
  vec3 c = mixed(u_color.rgb, streak, mix(.20, .11, calm));
  c *= 1. + (hash(vec2(n, seed + 1.)) - .5) * .014 + hair * mix(.045, .016, calm);
  // Where one swipe ran along the last it pushed up a hair of paint.
  float inner = row - floor(row + .5);
  float seam = abs(row - .5 * many) < .5 * many - .5 ? exp(-pow(inner / many * u_half.y * 2. / 1.3, 2.)) * smoothstep(.45, .8, valueNoise(vec2(p.x * .012, n + seed))) : 0.;
  float edge = exp(-pow((d + 1.6) / 1.2, 2.)) * smoothstep(.55, .9, valueNoise(v_local * .016 + seed * 3.));
  float h = u_high * (.6 * wet + hair * mix(.75, .22, calm) + seam * .5 + edge * .6 * wet) + threads * mix(.22, .10, wet);

  // Chosen: a line of the accent is drawn round with a small brush.
  float t = -box(v_local) - (slow - .5) * 1.4;
  float line = smoothstep(.2, 1.1, t) * smoothstep(4.4, 3.2, t) * u_on;
  float bristle = valueNoise(vec2(dot(v_local, vec2(.03)), t * 1.6) + seed);
  c = mix(c, mixed(u_accent, bristle, .5), line * .94);
  h += line * (.4 + .5 * bristle);
  cover = max(cover, line * smoothstep(.6, -.6, box(v_local) * u_dpr));
  lay(c, u_base + h * (1. - .4 * u_press) + .3 * u_hover, .16, cover * u_color.a * u_opacity);
}`;

/** One swipe of a loaded brush: buttons, labels, chosen things. */
export const STROKE = /* glsl */ `
${SHAPE}
uniform float u_flat;  // how far it has been pressed out
uniform float u_grain; // how much the bristles show
uniform float u_lip;   // how much paint was pushed aside
uniform float u_ragged; // how dry the brush is when it leaves
uniform vec3 u_touch;  // where the finger went in, and how deep
bool hasLeft() { return u_radii.x + u_radii.w < .5; }
bool hasRight() { return u_radii.y + u_radii.z < .5; }
void main() {
  float seed = fract(u_id * .618) * 50.;
  float size = min(u_half.x, u_half.y);
  bool isJoined = hasLeft() || hasRight();
  if (isJoined) seed = 0.;
  // No two go quite the same way.
  float way = isJoined || hash(vec2(seed, 2.)) > .3 ? 1. : -1.;
  float tilt = isJoined ? 0. : (hash(vec2(seed, 5.)) - .5) * .09;
  vec2 p = v_local * vec2(way, 1.);
  // Marks travel with the part, unless it has to match its neighbour's.
  vec2 s = isJoined ? v_scene : vec2(p.x, p.y + p.x * tilt);
  float threads = weave(v_scene);
  float hair = bristles(s, seed);

  // Parts joined in a row are one stroke, so a shared side has no edge.
  vec2 q = p;
  if (hasLeft()) q.x = max(q.x, 0.);
  // Nor is there one where the brush left: the paint only runs out.
  bool isRound = u_half.x < u_half.y * 1.2 && u_radii.x > size * .85;
  bool isOpen = u_ragged > .55 && !isRound && !(way > 0. && hasRight());
  if (hasRight() || isOpen) q.x = min(q.x, 0.);
  float d = box(q);
  float slow = valueNoise(s * vec2(.03, .05) + seed);
  float scale = min(size / 14., 1.);
  d += ((slow - .5) * 2.2 + hair * 1.5) * scale - 1.4 * u_flat * scale;
  float t = -d;
  // It leaves within the padding, so no word stands on bare canvas.
  float reach = isOpen ? clamp(u_half.x * .5, 3., 17.) * u_ragged * (1. - .3 * u_flat) : 0.;
  float belly = abs(p.y) / u_half.y;
  float left = u_half.x + min(8., u_half.x * .2) - p.x - min(2., size * .14) * belly * belly * belly;
  float cover = smoothstep(.6, -.6, d * u_dpr) * (reach > .5 ? dry(s, left, reach, threads, seed) : 1.);
  float wet = clamp(left / max(reach * 2.4, 1.), 0., 1.);

  // Pale paint is worked smooth in the middle, where dark words go on it.
  float pale = smoothstep(.45, .7, dot(u_color.rgb * u_color.rgb, vec3(.3, .5, .2)));
  float rest = mix(.35, .85, pale) * smoothstep(2.5, min(8., size * .6), t);
  hair *= 1. - rest;

  float body = 1. - exp(-max(t, 0.) * 1.1);
  // Paint is pushed aside along the way, here and there, and not at the ends.
  float side = u_half.y - abs(p.y);
  float aside = exp(-pow((side - 1.4) / 1.1, 2.)) * smoothstep(.42, .8, valueNoise(vec2(s.x * .035, sign(p.y) + seed))) * u_lip * (1. - .5 * u_flat);
  // The brush was set down here, and the paint stood up before it.
  float start = exp(-pow((p.x + u_half.x - 2.6) / 2., 2.)) * (hasLeft() ? 0. : 1.) * u_ragged;
  float h = u_high * (1. - .55 * u_flat) * body * mix(.1, .8, wet) + (aside * .7 + start * .45 * slow) * min(u_high, 1.) + hair * u_grain * 1.5 * (1. - .45 * u_flat) * body;
  h += threads * .12 * (1. - wet);

  // A finger smears what it touches along the stroke, and leaves a dent.
  vec2 off = p - u_touch.xy * vec2(way, 1.);
  float r = length(off * vec2(off.x > 0. ? .42 : .85, 1.)) / clamp(size * .85, 5., 15.);
  h += (exp(-pow((r - 1.4) / .4, 2.)) * .30 - exp(-r * r) * .7) * u_touch.z * u_high * body;

  float streak = smoothstep(.25, .75, valueNoise(vec2(s.x * .009 + seed, s.y * .23)) * .7 + valueNoise(vec2(s.x * .02, s.y * .6) + seed) * .3);
  vec3 c = mixed(u_color.rgb, streak, .62 * min(u_grain * 1.4, 1.) * (1. - rest));
  c *= (1. + hair * .30 * u_grain) * (1. + .05 * u_hover) * (1. - .06 * u_flat);
  float seam = min(hasLeft() ? p.x + u_half.x : 9., hasRight() ? u_half.x - p.x : 9.);
  h -= .5 * exp(-seam * seam * .7) * u_ragged;
  c *= 1. - .10 * exp(-seam * seam * .7) * u_ragged;
  lay(c, u_base + h, mix(.6, .2, u_disabled), cover * step(0., seam) * u_color.a * u_opacity * (1. - .5 * u_disabled));
}`;

/** Canvas left bare, with paint cut in round it. */
export const SCRAPE = /* glsl */ `
${SHAPE}
void main() {
  float seed = fract(u_id * .618) * 50.;
  float d = box(v_local);
  float slow = valueNoise(v_scene * .04 + seed);
  d += (slow - .5) * .7 * min(min(u_half.x, u_half.y) / 14., 1.);
  float inside = smoothstep(.5, -.5, d * u_dpr);
  float threads = weave(v_scene);
  float smear = valueNoise(v_scene * vec2(.012, .11) + seed);
  vec3 c = mixed(u_color.rgb, smear, mix(.06, .03, u_dark));
  c *= 1. + (threads - .6) * mix(.05, .12, u_dark);
  // A thin line of shade where the paint stops.
  c *= 1. - mix(.13, .22, u_dark) * exp(-pow((d + .7) / .9, 2.));
  float down = 1. - exp(min(d, 0.) * .9);
  float h = -u_high * down + (threads - .5) * .26 * down;
  float rim = exp(-pow((d - 1.) / .8, 2.)) * smoothstep(.35, .8, slow) * .30;
  float around = smoothstep(3., 1.5, d) * (1. - inside) * smoothstep(.02, .15, rim);
  pigment = vec4(clamp(c, 0., 1.), 1.) * inside * u_color.a * u_opacity;
  relief = mix(vec4(u_base + rim, .2, 0., 1.) * around, vec4(u_base + h, .04, 0., 1.), inside) * u_opacity;
}`;

/** A stroke pulled along bare canvas: fills, and a switch that is on. */
export const DRAG = /* glsl */ `
${SHAPE}
uniform float u_reach; // how long before its end it starts to run out
void main() {
  float seed = fract(u_id * .618) * 50.;
  // The end near the reader's eye moves; the marks stay where they were made.
  vec2 p = vec2(v_local.x + u_half.x, v_local.y);
  float threads = weave(v_scene);
  float hair = bristles(p * vec2(1., 1.5), seed);
  float slow = valueNoise(vec2(p.x * .03, seed + sign(p.y) * 4.));
  float d = box(u_reach > .5 ? vec2(min(v_local.x, 0.), v_local.y) : v_local) + (slow - .5) * 1.5 + hair * .9;
  float t = -d;
  float left = u_half.x - v_local.x + min(u_reach * .1, 1.5);
  float reach = min(u_reach, u_half.x * .7);
  float cover = smoothstep(.6, -.6, d * u_dpr) * (reach > .5 ? dry(p, left, reach, threads, seed) : 1.);
  float wet = clamp(left / max(reach * 2.5, 1.), 0., 1.);
  float body = 1. - exp(-max(t, 0.) * 1.2);
  float h = u_high * body * mix(.1, .8, wet) + hair * 1.05 * body + threads * .12 * (1. - wet);
  float streak = smoothstep(.3, .7, valueNoise(vec2(p.x * .012 + seed, p.y * .5)));
  vec3 c = mixed(u_color.rgb, streak, .55) * (1. + hair * .24);
  lay(c, u_base + h, .55, cover * u_color.a * u_opacity);
}`;

/** A dab: the brush set down, turned a little and lifted. */
export const DAB = /* glsl */ `
${SHAPE}
uniform float u_flat, u_grain;
void main() {
  float seed = fract(u_id * .618) * 50.;
  vec2 p = v_local;
  float size = min(u_half.x, u_half.y);
  float angle = atan(p.y, p.x);
  float d = box(p);
  d += (valueNoise(vec2(cos(angle), sin(angle)) * 1.5 + seed) - .5) * 1.3 * min(size / 10., 1.) - .6 * u_flat;
  float t = -d;
  // The marks curve round, as the wrist did.
  float turn = -.75 + .5 * length(p) / size;
  vec2 q = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * p;
  q.y += q.x * q.x * .035;
  float hair = bristles(q * vec2(1., 1.1) + seed, seed);
  float body = 1. - exp(-max(t, 0.) * .7);
  float lip = exp(-pow((t - 2.) / 1.3, 2.)) * (.4 + .8 * valueNoise(vec2(cos(angle), sin(angle)) * 1.1 + seed + 9.));
  // It came away in a soft peak, off centre.
  float peak = exp(-dot(p - size * vec2(.22, -.16), p - size * vec2(.22, -.16)) / (size * size * .12));
  float h = u_high * (1. - .4 * u_flat) * body * (.72 + .12 * lip + .30 * peak * u_grain) + hair * 1.35 * u_grain * body * min(size / 9., 1.);
  float streak = smoothstep(.25, .75, valueNoise(vec2(q.x * .03 + seed, q.y * .24)));
  vec3 c = mixed(u_color.rgb, streak, .45 * mix(.6, 1., u_grain)) * (1. + hair * .16 + .05 * u_hover);
  lay(c, u_base + h, .9, smoothstep(.5, -.5, d * u_dpr) * u_color.a * u_opacity * (1. - .45 * u_disabled));
}`;

/** A line scratched through wet paint with the wrong end of the brush. */
export const SCRATCH = /* glsl */ `
${SHAPE}
void main() {
  float seed = fract(u_id * .618) * 50.;
  float y = v_local.y + 1.1 * (valueNoise(vec2(v_scene.x * .008, seed)) - .5);
  float force = .75 + .5 * valueNoise(vec2(v_scene.x * .03, seed + 3.));
  float ends = smoothstep(0., 22., u_half.x - abs(v_local.x));
  float cut = exp(-y * y / .8) * ends * force;
  float burr = (exp(-pow((y - 1.9) / .8, 2.)) + .6 * exp(-pow((y + 1.9) / .8, 2.))) * ends * (.3 + .7 * valueNoise(vec2(v_scene.x * .06, seed)));
  float reach = smoothstep(4., 2.6, abs(y)) * ends;
  pigment = vec4(u_parentColor.rgb * mix(.80, .55, u_dark), 1.) * cut * .5 * u_opacity;
  relief = vec4(u_base + burr * .5 - cut * .85, .2, 0., 1.) * reach * u_opacity;
}`;

/** Lights the paint: one lamp up and to the left, and by night the footlights. */
export const LIGHT = /* glsl */ `
uniform sampler2D u_pigment, u_relief;
uniform vec2 u_offset; // from this buffer's pixels to those
uniform vec2 u_scene;
uniform float u_dpr, u_dark;
in vec2 v_scene;
out vec4 color;
float at(vec2 shift) { // in CSS pixels, y down
  return texture(u_relief, (gl_FragCoord.xy + u_offset + shift * vec2(u_dpr, -u_dpr)) / vec2(textureSize(u_relief, 0))).r;
}
void main() {
  vec2 here = (gl_FragCoord.xy + u_offset) / vec2(textureSize(u_relief, 0));
  vec3 c = texture(u_pigment, here).rgb;
  vec2 paint = texture(u_relief, here).rg;
  float h = paint.r;
  const float E = .5;
  vec2 slope = vec2(at(vec2(E, 0.)) - at(vec2(-E, 0.)), at(vec2(0., E)) - at(vec2(0., -E))) / (2. * E);
  vec3 n = normalize(vec3(-slope, 1.));

  const vec3 LAMP = vec3(-.527, -.602, .600);
  // Paint in the way of the lamp. The rays climb as they go, so a thick edge
  // throws a shadow about as long as it is high.
  float blocked = 0.;
  for (int i = 1; i <= 8; i++) {
    float far = float(i) * .5 + float(i * i) * .085;
    float over = at(LAMP.xy / .8 * far) - h - far * .75;
    blocked = max(blocked, over / (.35 + far * .16));
  }
  float shadow = smoothstep(0., 1.1, blocked);
  // How deep in a furrow this is: paint there glows with its own colour.
  float round_ = (at(vec2(3., 0.)) + at(vec2(-3., 0.)) + at(vec2(0., 3.)) + at(vec2(0., -3.))) * .25 - h;
  float furrow = clamp(round_ * .30, -.25, .55);

  float key = max(dot(n, LAMP), 0.) / LAMP.z;
  key = mix(key, 1. + (key - 1.) * .62, step(1., key)) * (1. - shadow);
  vec3 lin = c * c;
  vec3 sky = mix(vec3(.40, .43, .50), vec3(.46, .52, .55), u_dark);
  vec3 lamp = 1. - sky;
  vec3 light = sky * (1. - max(furrow, 0.) * .8) + lamp * key;

  // Light from the stage: broad, soft and from one side.
  float across = v_scene.x / max(u_scene.x, 900.);
  float down = v_scene.y / u_scene.y;
  light *= mix(1.02 - .07 * smoothstep(.1, 1.2, across * .8 + down * .4), .92, u_dark);
  if (u_dark > .5) {
    const vec3 FOOT = vec3(.12, .80, .588);
    float near = pow(smoothstep(.1, 1.05, down), 1.6) * (.75 + .25 * cos((across - .45) * 3.));
    float warm = max(dot(n, FOOT), 0.) / FOOT.z;
    // What lies flat stays cool. Only paint that faces the lights turns warm.
    light += vec3(.20, .25, .25) * near + vec3(1., .50, .22) * (.2 + .35 * near) * max(warm - 1.08, 0.);
  }
  lin *= light;
  // The footlights hang in the air a little, too.
  if (u_dark > .5) lin += vec3(.006, .010, .012) * pow(smoothstep(.35, 1., down), 1.5);
  // Shade in a painting is a deeper colour, not a blacker one.
  float dim = clamp(1. - dot(light, vec3(.33)), 0., 1.);
  lin = mix(lin, lin * mix(c, vec3(1.), .55) * vec3(1.02, .98, 1.10), dim * .7);

  vec3 halfway = normalize(LAMP + vec3(0., 0., 1.));
  float glint = pow(max(dot(n, halfway), 0.), 46.) * paint.g * (1. - shadow);
  lin += mix(vec3(.30, .29, .27), vec3(.13, .15, .16), u_dark) * glint;

  vec2 p = floor(gl_FragCoord.xy);
  color = vec4(sqrt(clamp(lin, 0., 1.)) + (hash(p) + hash(p + 71.3) - 1.) / 255., 1.);
}`;

/** Puts the finished picture on the page. */
export const SHOW = /* glsl */ `
uniform sampler2D u_picture;
uniform vec2 u_shift;
out vec4 color;
void main() { color = texelFetch(u_picture, ivec2(gl_FragCoord.xy + u_shift), 0); }`;
