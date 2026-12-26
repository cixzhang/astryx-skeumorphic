import {SHAPE_UNIFORMS} from 'astryx-skeumorphic/scene';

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
`;

const SHAPE = /* glsl */ `
${SHAPE_UNIFORMS}
${PAINT}
${HAND}
uniform float u_base; // the surface it lies on
uniform float u_high; // how thick it is, or how deep
float box(vec2 p) { return roundedBox(p, u_half, u_radii); }
`;

/** One long, dry stroke of a wide brush, for the tile the ground is made of. */
export const SCUMBLE = /* glsl */ `
${PAINT}
${HAND}
uniform vec4 u_stroke; // direction, length, width
uniform vec3 u_hue;
uniform float u_seed;
in vec2 v_local;
void main() {
  vec2 along = u_stroke.xy;
  vec2 p = vec2(dot(v_local, along), dot(v_local, vec2(-along.y, along.x)));
  p.y += 5. * sin(p.x * .013 + u_seed);
  vec2 size = u_stroke.zw * .5;
  float across = abs(p.y) / size.y;
  float run = p.x / size.x * .5 + .5;
  if (across > 1. || run < 0. || run > 1.) discard;
  float hair = bristles(p, u_seed);
  // It dries out as it goes, so the far end breaks up into threads.
  float wet = 1.1 - run * 1.15 - .5 * across * across * across;
  float cover = smoothstep(.0, .5, wet + hair * 1.1) * smoothstep(0., .07, run) * smoothstep(1., .82, across);
  pigment = vec4(u_hue, 1.) * cover * .62;
  relief = vec4(hair * .5 + .22 * exp(-pow((across - .86) / .1, 2.)), 0., 0., 1.) * cover * .8;
}`;

/** Primed canvas with a thin wash scumbled over it. */
export const GROUND = /* glsl */ `
${PAINT}
${HAND}
uniform sampler2D u_hues, u_marks;
uniform vec3 u_ground, u_a, u_b;
uniform float u_dark;
in vec2 v_scene;
void main() {
  vec2 at = vec2(v_scene.x, -v_scene.y) / 1024.;
  vec3 hue = texture(u_hues, at).rgb;
  float drift = valueNoise(v_scene / 380.) - .5;
  // Where the wash went on thicker it fills the weave.
  float bare = smoothstep(.25, .8, valueNoise(v_scene * vec2(.016, .011) + 3.) + .35 * hue.b);
  float threads = mix(.5, weave(v_scene), mix(.25, .9, bare));
  // Two pigments pull the ground apart, and a third axis is only its value.
  vec3 c = u_ground + (u_a - u_ground) * (hue.r * mix(.5, .32, u_dark) + drift * .3) + (u_b - u_ground) * (hue.g * mix(.5, .32, u_dark) - drift * .3);
  c *= 1. + hue.b * mix(.024, .05, u_dark) + (threads - .5) * mix(.022, .06, u_dark);
  lay(c, texture(u_marks, at).r * .5 + threads * .2, .12, 1.);
}`;

/** A card: paint spread with a knife, and the ridge it pushed up at the edge. */
export const SLAB = /* glsl */ `
${SHAPE}
uniform vec3 u_accent;
void main() {
  float seed = fract(u_id * .618) * 50.;
  float d = box(v_local);
  // A small patch takes less paint, and has no room for a second ridge.
  float room = smoothstep(18., 44., min(u_half.x, u_half.y));
  // The knife leaned one way: long, shallow facets and a few drag lines.
  vec2 q = mat2(.992, .122, -.122, .992) * v_local + seed * 9.;
  float facet = valueNoise(q * vec2(.0052, .021)) + .45 * valueNoise(q * vec2(.011, .06) + 5.);
  float drag = valueNoise(vec2(q.x * .006, q.y * .8)) - .5;
  float calm = smoothstep(0., -26., d);
  float h = u_high + facet * .75 + drag * mix(.16, .05, calm);
  float streak = valueNoise(q * vec2(.0046, .034) + 11.);
  vec3 c = mixed(u_color.rgb, streak, mix(.22, .13, calm));
  float cover = 1.;
  if (d > -16.) {
    float slow = valueNoise(v_local * .021 + seed);
    float quick = valueNoise(v_local * .11 + seed);
    d += (slow - .5) * 1.1 + (quick - .5) * .5;
    float t = -d;
    // Pushed-up paint: heavy in some places, wiped flat in others, and it
    // carries the marks of whatever dragged it there.
    float heavy = smoothstep(.30, .85, valueNoise(v_local * vec2(.013, .017) + seed * 3.));
    float drawn = valueNoise(vec2(dot(v_local, vec2(.05, .05)), t * 1.1) + seed);
    float ridge = exp(-pow((t - 1.8 - 1.6 * slow) / (1.2 + 1.7 * heavy), 2.)) * (.10 + 1.25 * heavy + .35 * (quick - .5));
    ridge += exp(-pow((t - 7. - 3. * slow) / 2.2, 2.)) * heavy * .3 * room;
    ridge *= (.7 + .6 * drawn) * mix(.55, 1., room);
    h = h * (1. - exp(-max(t, 0.) * .95)) + ridge * u_high * .95;
    c = mix(c, c * 1.035 + .012, ridge);
    cover = smoothstep(.5, -.5, d * u_dpr);
    // Chosen: the accent is dragged round inside the ridge.
    float line = smoothstep(1.6, 2.6, t) * smoothstep(6. + 1.4 * slow, 4.4 + 1.4 * slow, t) * u_on;
    c = mix(c, mixed(u_accent, quick, .5), line * .92);
    h += line * .7;
  }
  lay(c, u_base + h * (1. - .45 * u_press) + .5 * u_hover, .3, cover * u_color.a * u_opacity);
}`;

/** One loaded stroke with real body: buttons, labels, bubbles. */
export const STROKE = /* glsl */ `
${SHAPE}
uniform float u_flat;  // how far it has been pressed out
uniform float u_grain; // how much the bristles show
uniform float u_lip;   // how much paint stands at its edges
uniform float u_ragged;
uniform vec3 u_touch;  // where the finger went in, and how deep
bool hasLeft() { return u_radii.x + u_radii.w < .5; }
bool hasRight() { return u_radii.y + u_radii.z < .5; }
void main() {
  vec2 p = v_local;
  float seed = fract(u_id * .618) * 50.;
  float size = min(u_half.x, u_half.y);
  bool isJoined = hasLeft() || hasRight();
  if (isJoined) seed = 0.;
  // Marks travel with the part, unless it has to match its neighbour's.
  vec2 s = isJoined ? v_scene : v_local;
  float hair = bristles(s, seed);

  // Parts joined in a row are one stroke, so a shared side has no edge.
  vec2 q = p;
  if (hasLeft()) q.x = max(q.x, 0.);
  if (hasRight()) q.x = min(q.x, 0.);
  float d = box(q);
  float slow = valueNoise(s * .035 + seed);
  float quick = valueNoise(s * .16 + seed);
  d += ((slow - .5) * 1.1 + (quick - .5) * .5) * min(size / 14., 1.);
  float ends = smoothstep(u_half.x - 9., u_half.x - 1., abs(q.x)) * u_ragged;
  d += ends * (hair + .12) * (q.x > 0. ? 4.2 : 1.2);
  d -= 2.2 * u_flat * min(size / 14., 1.);
  float t = -d;
  // Pale paint is worked smooth in the middle, where dark words go on it.
  float pale = smoothstep(.45, .7, dot(u_color.rgb * u_color.rgb, vec3(.3, .5, .2)));
  float rest = pale * smoothstep(2.5, min(8., size * .6), t);
  hair *= 1. - .8 * rest;

  float steep = mix(1.25, .8, u_flat);
  float body = 1. - exp(-max(t, 0.) * steep);
  float plump = .35 + 1.0 * slow + .5 * (quick - .5);
  // The brush squeezes paint out to its sides, not ahead of it or behind.
  vec2 side = roundedBoxNormal(q, u_half, u_radii);
  plump *= mix(1., .12 + 1.05 * side.y * side.y, u_ragged);
  float lip = exp(-pow((t - 2.1) / mix(1.35, 2.2, u_flat), 2.)) * plump * u_lip;
  // Where the brush lifted it left a soft heap, and it drew that along.
  float heap = exp(-pow((q.x - u_half.x + 8.) / 6., 2.)) * smoothstep(1., .3, abs(p.y) / u_half.y) * u_ragged;
  float high = u_high * (1. - .62 * u_flat);
  float grain = u_grain * (1. - .5 * u_flat);
  // It was set down full and dragged off to the right.
  float start = exp(-pow((q.x + u_half.x - 6.) / 9., 2.)) * u_ragged;
  float h = high * body * (.74 + .42 * lip + .12 * heap + .12 * start) + hair * grain * 1.25 * body * (1. + .8 * heap - .6 * start);

  // A finger leaves a dent, and what was there stands round it.
  float r = length((p - u_touch.xy) * vec2(.72, 1.)) / clamp(size * .85, 5., 15.);
  h += (exp(-pow((r - 1.5) / .40, 2.)) * .36 - exp(-r * r) * .85) * u_touch.z * u_high * body;

  float streak = smoothstep(.25, .75, valueNoise(vec2(s.x * .009 + seed, s.y * .23)) * .7 + valueNoise(vec2(s.x * .02, s.y * .6) + seed) * .3);
  vec3 c = mixed(u_color.rgb, streak, .52 * min(u_grain * 1.4, 1.) * (1. - .82 * rest));
  c *= 1. + hair * .34 * u_grain;
  c *= (1. + .05 * u_hover) * (1. - .07 * u_flat);
  float seam = min(hasLeft() ? p.x + u_half.x : 9., hasRight() ? u_half.x - p.x : 9.);
  h -= .9 * exp(-seam * seam * .7) * u_ragged;
  lay(c, u_base + h, mix(.85, .3, u_disabled), smoothstep(.5, -.5, d * u_dpr) * step(0., seam) * u_color.a * u_opacity * (1. - .5 * u_disabled));
}`;

/** Paint scraped away, down to the weave. */
export const SCRAPE = /* glsl */ `
${SHAPE}
void main() {
  float seed = fract(u_id * .618) * 50.;
  float d = box(v_local);
  float slow = valueNoise(v_scene * .04 + seed);
  float quick = valueNoise(v_scene * .17 + seed);
  d += ((slow - .5) * .8 + (quick - .5) * .3) * min(min(u_half.x, u_half.y) / 14., 1.);
  float inside = smoothstep(.4, -.4, d * u_dpr);
  float threads = weave(v_scene);
  // A little paint stays behind between the threads, and in long smears.
  float smear = valueNoise(v_scene * vec2(.012, .11) + seed);
  vec3 c = mixed(u_color.rgb, smear, mix(.14, .04, u_dark));
  c *= 1. + (threads - .62) * mix(.05, .10, u_dark) + (smear - .5) * mix(.02, .08, u_dark);
  // The wall across from the lamp was scraped to a gentler slope.
  float across = max(dot(roundedBoxNormal(v_local, u_half, u_radii), vec2(.66, .75)), 0.);
  float down = 1. - exp(min(d, 0.) * mix(.8, .36, across));
  float h = -u_high * down + (threads - .5) * .24 * down;
  // What was scraped off lies along the rim.
  float rim = exp(-pow((d - 1.2) / 1.1, 2.)) * (.05 + 1.1 * smoothstep(.45, .9, slow)) * .55 * min(u_high, 1.4);
  float around = smoothstep(4., 2., d) * (1. - inside) * smoothstep(.02, .2, rim);
  pigment = vec4(clamp(c, 0., 1.), 1.) * inside * u_color.a * u_opacity;
  relief = mix(vec4(u_base + rim, .3, 0., 1.) * around, vec4(u_base + rim * .4 + h, .1, 0., 1.), inside) * u_opacity;
}`;

/** A stroke dragged along a groove: fills, and a switch that is on. */
export const DRAG = /* glsl */ `
${SHAPE}
void main() {
  float seed = fract(u_id * .618) * 50.;
  // The end near the reader's eye moves; the marks stay where they were made.
  vec2 p = vec2(v_local.x + u_half.x, v_local.y);
  float hair = bristles(p * vec2(1., 1.35), seed);
  float d = box(v_local);
  float tip = smoothstep(u_half.x - 7., u_half.x, v_local.x);
  float slow = valueNoise(vec2(p.x * .05, seed));
  d += (slow - .5) * .7 + tip * (hair + .15) * 2.;
  float t = -d;
  float across = clamp(abs(v_local.y) / u_half.y, 0., 1.);
  float body = 1. - exp(-max(t, 0.) * 1.1);
  float heap = exp(-pow((v_local.x - u_half.x + 6.) / 4.5, 2.));
  float lip = exp(-pow((t - 1.5) / 1., 2.)) * (.3 + slow);
  float h = u_high * body * (.8 + .32 * lip + .35 * heap + .18 * slow) + hair * .85 * body * (1. - .5 * across);
  float streak = smoothstep(.3, .7, valueNoise(vec2(p.x * .012 + seed, p.y * .45)));
  vec3 c = mixed(u_color.rgb, streak, .62) * (1. + hair * .2);
  lay(c, u_base + h, .85, smoothstep(.5, -.5, d * u_dpr) * u_color.a * u_opacity);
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
  float body = 1. - exp(-max(t, 0.) * .85);
  float lip = exp(-pow((t - 2.) / 1.3, 2.)) * (.4 + .8 * valueNoise(vec2(cos(angle), sin(angle)) * 1.1 + seed + 9.));
  // It came away in a soft peak, off centre.
  float peak = exp(-dot(p - size * vec2(.22, -.16), p - size * vec2(.22, -.16)) / (size * size * .12));
  float h = u_high * (1. - .4 * u_flat) * body * (.80 + .15 * lip + .26 * peak * u_grain) + hair * 1.35 * u_grain * body * min(size / 9., 1.);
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
