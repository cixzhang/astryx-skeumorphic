import {SHAPE_UNIFORMS, TAB_EDGE} from 'astryx-skeuomorphic/scene';

/**
 * How far a point one unit up moves up the page. The camera looks down from
 * the reader's side, so the near side of everything is in view.
 */
export const TILT = 0.62;

/** Daylight from a tall window up and to the left. By night, one lamp hangs there. */
const LIGHT = /* glsl */ `
uniform float u_dark;
const float TILT = ${TILT};
const vec3 LAMP = vec3(-.40, -.53, .748);
const vec3 EYE = vec3(0., .527, .850);
/** Which way shade falls on a level surface, per unit of height. */
const vec2 FALL = vec2(.30, .42);

/** Light arriving at a face, where level ground gets exactly one. */
vec3 arriving(vec3 n, vec3 through, vec3 bounce) {
  // Crumb lets light creep round, and gives it back in its own colour.
  vec3 wrap = .12 + .7 * through;
  vec3 lamp = max((dot(n, LAMP) + wrap) / (1. + wrap), 0.);
  vec3 level = (LAMP.z + wrap) / (1. + wrap);
  vec3 warm = mix(vec3(1.02, 1., .97), vec3(1.12, .99, .84), u_dark);
  vec3 cool = mix(vec3(1.), vec3(.93, .97, 1.04), u_dark);
  vec3 sky = mix(bounce, cool, .5 + .5 * n.z);
  float key = mix(.58, .70, u_dark);
  return (lamp * warm * key + sky * (1. - key)) / (level * warm * key + cool * (1. - key));
}
float dither() { return (fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584)))) - .5) / 255.; }
/** Lays a flat colour over premultiplied paint. */
vec4 lay(vec4 under, vec3 ink, float alpha) { return vec4(ink, 1.) * alpha + under * (1. - alpha); }
/** Shade is never quite black. */
vec3 dusk() { return mix(vec3(.25, .21, .18), vec3(.03), u_dark); }
/** How far away the window or the lamp is, across the page. */
uniform vec2 u_scene;
in vec2 v_scene;
float fromLight() {
  vec2 at = vec2(v_scene.x / max(u_scene.x, 1.), v_scene.y / 1100.);
  return length((at - vec2(.18, .02)) * vec2(1., .75));
}
/** The soft gleam of egg wash, or none at all on flour. */
float gleam(vec3 n, float tight) {
  vec3 r = reflect(-EYE, n);
  return exp((dot(r, normalize(vec3(-.42, -.62, .66))) - 1.) * tight);
}
`;
const UNIFORMS = SHAPE_UNIFORMS.replace(', u_dark;', ';').replace('in vec2 v_scene;', '');

/**
 * One tile of lightly trowelled stucco, baked once: which way it leans in red
 * and green, how high it stands in blue.
 */
export const STUCCO = /* glsl */ `
uniform vec2 u_size;
out vec4 color;
/** Value noise that repeats after \`period\` cells. */
float tiled(vec2 p, vec2 period) {
  vec2 i = floor(p), f = p - i;
  f = f * f * f * (f * (f * 6. - 15.) + 10.);
  vec2 a = mod(i, period), b = mod(i + 1., period);
  return mix(mix(hash(a), hash(vec2(b.x, a.y)), f.x), mix(hash(vec2(a.x, b.y)), hash(b), f.x), f.y);
}
float height(vec2 uv) {
  vec2 bend = vec2(tiled(uv * 6. + 3., vec2(6.)), tiled(uv * 6. + 11.3, vec2(6.))) - .5;
  vec2 at = uv + bend * .10;
  // The trowel presses the tops flat, and skips over the hollows.
  float lay = tiled(at * vec2(16., 24.), vec2(16., 24.)) * .5 + tiled(at * vec2(36., 48.), vec2(36., 48.)) * .5;
  float flatTops = smoothstep(.18, .78, lay);
  float sand = tiled(uv * 128., vec2(128.)) * .6 + tiled(uv * 256., vec2(256.)) * .4;
  return flatTops + sand * .16;
}
void main() {
  vec2 uv = gl_FragCoord.xy / u_size;
  vec2 e = vec2(1. / 512., 0.);
  float h = height(uv);
  color = vec4(.5 + .5 * (height(uv + e.xy) - h), .5 + .5 * (height(uv + e.yx) - h), h / 1.2, 1.);
}`;

/** Clean plaster in daylight, or by one lamp. The trowel is felt more than seen. */
export const WALL = /* glsl */ `
uniform vec3 u_ground;
uniform sampler2D u_stucco;
out vec4 color;
${LIGHT}
void main() {
  vec3 tile = textureLod(u_stucco, v_scene / 512., 0.).xyz;
  vec2 lean = (tile.xy - .5) * 2.;
  float relief = dot(lean, vec2(-.6, -.8)) * -mix(.026, .055, u_dark) + (tile.z - .75) * mix(.003, .012, u_dark);
  float far = fromLight();
  // It never gets darker than the page colour by day.
  vec3 day = vec3(1. + .016 * smoothstep(1.1, 0., far));
  vec3 night = mix(vec3(1.16, 1.12, 1.06), vec3(.98), smoothstep(0., 1., far));
  color = vec4(u_ground * mix(day, night, u_dark) * (1. + relief) + dither(), 1.);
}`;

/** Walks along the line of sight to a slab with rolled edges, sitting on the bench. */
const SLAB = /* glsl */ `
/** Squashed, it spreads mostly sideways. */
#define GROWN vec2(u_swell, u_swell * .25)
float outline(vec2 p) { return roundedBox(p, u_half + GROWN, u_radii + GROWN.y); }
vec2 profile(vec3 p) { return vec2(outline(p.xy) + u_round, p.z - u_top + u_round); }
float slab(vec2 w) { return min(max(w.x, w.y), 0.) + length(max(w, 0.)) - u_round; }
/** Returns how much of the pixel it covers. */
float meet(vec2 face, out vec3 n, out float z) {
  const vec3 ALONG = vec3(0., -.527, -.850);
  vec3 p = vec3(face, u_top), best = p;
  float closest = 1e3;
  for (int i = 0; i < 18; i++) {
    float d = slab(profile(p));
    if (d < closest) { closest = d; best = p; }
    if (d < .02) break;
    p += ALONG * d;
    if (p.z < 0.) break;
  }
  vec2 w = profile(best);
  vec2 side = roundedBoxNormal(best.xy, u_half + GROWN, u_radii + GROWN.y);
  n = vec3(0., 0., 1.);
  if (w.x > 0. && w.y > 0.) n = normalize(vec3(side * w.x, w.y));
  else if (w.x > w.y) n = vec3(side, 0.);
  z = best.z;
  return closest < .02 ? 1. : clamp(1. - closest * u_dpr, 0., 1.);
}
/** Its shade on the bench, warmed by its own colour close by. */
vec4 shadeBelow(vec2 ground, vec3 tone) {
  float tall = max(u_top, .6);
  float d0 = outline(ground);
  float touching = softShadow(outline(ground - FALL * tall * .35), 1.5 + tall * .22) * .24;
  float thrown = softShadow(outline(ground - FALL * tall * 1.1) + tall * .1, 2. + tall * 1.1) * .18;
  float close = exp(-max(d0, 0.) / 1.5) * .18;
  float shade = 1. - (1. - touching) * (1. - thrown) * (1. - close);
  shade = clamp(shade * u_shade * mix(1., 1.8, u_dark), 0., .9);
  float glow = exp(-max(d0, 0.) / (2. + tall * .5)) * .38 * u_shade;
  return vec4(mix(dusk(), tone * mix(.72, .4, u_dark), clamp(glow, 0., .5)), 1.) * shade;
}`;
const SLAB_UNIFORMS = /* glsl */ `
uniform float u_top;    // how high it stands
uniform float u_base;   // where its foot is, in pixels below the drawn box
uniform float u_round;  // radius of its rolled edge
uniform float u_swell;  // how far it bulges out, squashed
uniform float u_shade;  // how much shade it throws
`;

/**
 * A bun. Browned on top, where the heat reached it first, and pale down the
 * sides, where it touched the next one.
 */
export const BUN = /* glsl */ `
${UNIFORMS}
${SLAB_UNIFORMS}
uniform float u_wash;   // egg wash, 0 to 1
uniform float u_flour;
uniform float u_slash;  // a baker's cut across the top, 0 to 1
uniform vec3 u_dent;    // where a finger is, and how far in
uniform float u_crease; // how wrinkled the crust is, 0 to 1
uniform float u_dull;   // how much of its shine the squeezing took
out vec4 color;
${LIGHT}
${SLAB}
/** One fold. It fades in and out along its length, where it likes. */
float fold(float i, float reach) {
  return (.35 + .65 * hash(vec2(i, u_id))) * smoothstep(.22, .68, valueNoise(vec2(i * 3.7 + u_id, reach * .07)));
}
/** Folds that run out from the finger, \`count\` of them in a full turn. */
float folds(float turn, float reach, float count) {
  float at = turn * count, i = floor(at), f = at - i;
  // Each is a soft valley, narrower than the swell beside it.
  return -fold(mod(i, count) + count, reach) * exp(-f * f * 9.) - fold(mod(i + 1., count) + count, reach) * exp(-(1. - f) * (1. - f) * 9.);
}
/** How high the wrinkled crust stands at a point, in pixels. */
float crumple(vec2 p) {
  vec2 to = p - u_dent.xy;
  // Crust is uneven, so no fold is straight.
  to += (vec2(valueNoise(p * .14 + u_id), valueNoise(p * .14 - u_id)) - .5) * 7.;
  float reach = length(to);
  float turn = atan(to.y, to.x) / 6.2831853 + .5;
  // Further out there is room for more folds, so they stay as fine.
  float octave = clamp(log2(max(reach, 1.) / 11.), 0., 2.);
  float fine = octave < 1.
    ? mix(folds(turn, reach, 16.), folds(turn, reach, 32.), smoothstep(.3, .7, octave))
    : mix(folds(turn, reach, 32.), folds(turn, reach, 64.), smoothstep(1.3, 1.7, octave));
  float bunched = 1. + .8 * smoothstep(11., 3., -outline(p));
  return fine * smoothstep(3., 10., reach) * exp(-reach / 42.) * bunched;
}
void main() {
  vec2 ground = v_local - vec2(0., u_base);
  vec2 face = ground + vec2(0., TILT * u_top);
  vec3 n; float z;
  float cover = meet(face, n, z);
  vec3 crust = u_color.rgb;
  vec4 under = cover < 1. ? shadeBelow(ground, crust) : vec4(0.);
  if (cover <= 0.) { color = under * u_opacity; return; }

  float inset = -outline(face);
  float reach = min(min(u_half.x, u_half.y), 15.);
  // The whole top is domed, most toward its edges.
  vec2 at = face / (u_half + GROWN);
  float level = smoothstep(.55, 1., n.z);
  n = normalize(n + vec3(at * abs(at) * mix(.34, .20, u_slash), 0.) * level);
  vec2 to = face - u_dent.xy;
  float well = exp(-dot(to, to) / 190.) * u_dent.z;
  n = normalize(n + vec3(-to * well * .028, 0.));
  if (u_crease > 0.) {
    const vec2 e = vec2(.6, 0.);
    vec2 lean = vec2(crumple(face + e.xy) - crumple(face - e.xy), crumple(face + e.yx) - crumple(face - e.yx)) / (2. * e.x);
    n = normalize(n - vec3(lean * u_crease * 1.35, 0.) * smoothstep(.2, .7, n.z));
  }

  // Even under the words, blotchy and floured only toward the edge.
  float edge = 1. - smoothstep(reach * .15, reach * .75, inset);
  float blotch = valueNoise(v_local * .16 + u_id * 7.) * .65 + valueNoise(v_local * .55 + u_id * 3.) * .35 - .5;
  float bake = smoothstep(-1.5, reach * .62, inset + blotch * 5. * edge) * smoothstep(-.5, 5., z);
  vec3 dough = mix(crust, mix(vec3(1., .945, .82), vec3(.66, .56, .44), u_dark), .66);
  vec3 tone = mix(dough, crust * (1. + blotch * mix(.03, .12, edge)), bake);
  // Its very foot sat on the hot tray.
  tone = mix(tone, crust * .82, smoothstep(1.6, 0., z) * .5);

  if (u_slash > 0.) {
    // The cut opened in the oven, and the crumb inside stayed pale.
    vec2 q = vec2(face.x * .80 + face.y * .60, face.y * .80 - face.x * .60);
    float len = u_half.x * .56;
    float cut = length(vec2(max(abs(q.x) - len, 0.), q.y + q.x * q.x * .012)) - 1.5 * (1. - .5 * abs(q.x) / len);
    float open = smoothstep(.6, -.6, cut) * u_slash;
    tone = mix(tone, dough * 1.02, open * .85);
    n = normalize(n + vec3(0., clamp(q.y, -1.5, 1.5) * .22, 0.) * smoothstep(3., 0., abs(cut)) * u_slash);
  }

  vec3 albedo = toLinear(clamp(tone, 0., 1.));
  float occlusion = mix(.60, 1., smoothstep(-1., 5.5, z)) * (1. - well * .13);
  vec3 bounce = toLinear(u_parentColor.rgb) * .7;
  vec3 c = albedo * arriving(n, albedo, bounce) * pow(vec3(occlusion), 1.3 - .9 * sqrt(albedo));
  // Light comes out again where the bread is thin.
  c += pow(albedo, vec3(.75)) * (1. - smoothstep(0., 7., inset)) * .10 * smoothstep(0., 3., z);
  // A squeezed crust scatters the light: its gleam is wider, and far fainter.
  float sheen = max(gleam(n, 9.) - gleam(vec3(0., 0., 1.), 9.), 0.) * (1. - .85 * u_dull) + gleam(n, mix(38., 10., u_dull)) * mix(.8, .06, u_dull);
  c += sheen * u_wash * mix(vec3(.30, .27, .21), vec3(.24, .16, .08), u_dark) * occlusion * (1. - .6 * u_disabled);

  if (u_flour > 0.) {
    float grain = hash(floor(v_local * 1.6) + u_id * 13.);
    float drift = valueNoise(v_local * .22 + u_id * 5.);
    float dust = smoothstep(.80, 1., grain * .55 + drift * .5) * edge * smoothstep(.45, .8, n.z);
    c = mix(c, toLinear(mix(vec3(1., .985, .95), vec3(.72, .68, .62), u_dark)), dust * u_flour * mix(.75, .3, u_dark));
  }
  c *= 1. + .06 * u_hover * (1. - u_dull);
  color = lay(under, toSrgb(clamp(c, 0., 1.)) + dither(), cover * u_color.a) * u_opacity;
}`;

/** A painted counter top. Biscuits, icing and labels too. */
export const BOARD = /* glsl */ `
${UNIFORMS}
${SLAB_UNIFORMS}
uniform vec3 u_side;    // what it is made of, under the paint
uniform float u_grain;
uniform vec4 u_band;    // egg wash brushed round the edge
uniform float u_wash;
out vec4 color;
${LIGHT}
${SLAB}
/** Long soft streaks, with a ring or two wandering through them. */
float grainAt(vec2 p) {
  p += vec2(u_id * 37., u_id * 91.);
  float bend = valueNoise(p * vec2(.006, .02)) * 9.;
  float broad = valueNoise(vec2(p.x * .004, p.y * .11 + bend));
  float fine = valueNoise(vec2(p.x * .018, p.y * .75 + bend * 3.));
  return (broad * .6 + fine * .4 - .5) * u_grain;
}
void main() {
  vec2 ground = v_local - vec2(0., u_base);
  vec2 face = ground + vec2(0., TILT * u_top);
  float inset = -outline(face);
  vec3 paint = u_color.rgb;
  if (u_grain > 0.) paint *= 1. + grainAt(face) * mix(.010, .03, u_dark);
  // By night, the end nearest the lamp is the lighter one.
  paint *= mix(vec3(1.), mix(vec3(1.06, 1.045, 1.02), vec3(.985), smoothstep(0., 1., fromLight())), u_dark);
  // Most of a board is level, and a level face is its own colour.
  if (inset > u_round * 1.5 + 1.) {
    color = vec4(paint * (1. + .02 * u_hover) + dither(), 1.) * u_color.a * u_opacity;
    return;
  }
  vec3 n; float z;
  float cover = meet(face, n, z);
  vec4 under = cover < 1. ? shadeBelow(ground, u_side) : vec4(0.);
  if (cover <= 0.) { color = under * u_opacity; return; }
  // The paint is thinner where the edge turns down.
  float worn = smoothstep(.80, .35, n.z);
  vec3 wood = u_side * (1. + (valueNoise(vec2(face.x * .05 + u_id, z * 1.3)) - .5) * .10 * step(.01, u_grain));
  vec3 tone = mix(paint, wood, worn);
  // Brushed on top, and just over the edge.
  float band = smoothstep(u_round * .7 + .6, u_round * .7 - .6, inset) * smoothstep(.34, .5, n.z) * u_band.a;
  tone = mix(tone, u_band.rgb, band);
  vec3 albedo = toLinear(clamp(tone, 0., 1.));
  float occlusion = mix(.62, 1., smoothstep(-1.5, 4.5, z));
  vec3 c = albedo * arriving(n, albedo, toLinear(u_parentColor.rgb) * .7) * pow(vec3(occlusion), 1.25 - .8 * sqrt(albedo));
  // The bright room fills the side that faces away from the lamp.
  c = max(c, albedo * mix(.56, .34, u_dark));
  float wash = max(u_wash, band * .9);
  c += (max(gleam(n, 9.) - gleam(vec3(0., 0., 1.), 9.), 0.) + gleam(n, 34.) * .6) * wash * mix(vec3(.26), vec3(.17, .12, .07), u_dark);
  // A sanded top edge catches the light.
  c += smoothstep(.98, .80, n.z) * smoothstep(.3, .75, dot(n, LAMP)) * mix(.05, .035, u_dark);
  c *= 1. + .04 * u_hover;
  color = lay(under, toSrgb(clamp(c, 0., 1.)) + dither(), cover * u_color.a) * u_opacity;
}`;

/**
 * The front of the counter, rising round the open tab. Behind it the top is set
 * back, like a shelf. The tab's edge is brushed with egg wash, as a chosen card's
 * is, and that runs out as it comes down to the counter.
 */
export const TABS = /* glsl */ `
${TAB_EDGE}
uniform vec3 u_paint, u_crust;
uniform float u_dpr;
uniform bool u_hasCard;
out vec4 color;
${LIGHT}
void main() {
  float px = .5 / u_dpr;
  float d = tabEdge(v_scene);
  // The shelf is cut inside the card, so the card keeps its own rolled edge.
  float rim = u_hasCard ? cardEdge(v_scene) + 7. : -1e3;
  float shelf = smoothstep(px, -px, rim);
  float drop = softShadow(-rim - .5, 5.) * .16 * float(u_hasCard);
  float touching = softShadow(tabEdge(v_scene - FALL * 2.2), 2.4) * .20;
  float thrown = softShadow(tabEdge(v_scene - FALL * 6.), 9.) * .13;
  float close = exp(-max(d, 0.) / 1.6) * .13;
  float shade = 1. - (1. - drop) * (1. - touching) * (1. - thrown) * (1. - close) * (1. - mix(.035, .24, u_dark));
  vec4 paint = vec4(dusk(), 1.) * min(shade * mix(1., 1.5, u_dark), .8) * shelf * smoothstep(-px, px, d);

  vec2 e = vec2(.5, 0.);
  vec2 side = normalize(vec2(tabEdge(v_scene + e.xy) - tabEdge(v_scene - e.xy), tabEdge(v_scene + e.yx) - tabEdge(v_scene - e.yx)) + 1e-5);
  // The edge is rolled over, like a board's.
  const float ROUND = 4.;
  float out_ = clamp((d + ROUND) / ROUND, 0., .92);
  vec3 n = vec3(side * out_, sqrt(1. - out_ * out_));
  float onTab = smoothstep(u_tab.w - 3., u_tab.w - 20., v_scene.y);
  float band = smoothstep(-3.4, -2.4, d) * onTab;
  vec3 albedo = toLinear(mix(u_paint, u_crust, band));
  vec3 c = max(albedo * arriving(n, albedo, toLinear(u_paint) * .7), albedo * mix(.56, .34, u_dark));
  c += gleam(n, 34.) * band * mix(.16, .06, u_dark);
  float inside = smoothstep(px, -px, d) * shelf;
  // Past its edge this is the counter already drawn.
  color = lay(paint, toSrgb(clamp(c, 0., 1.)) + dither(), inside * smoothstep(-ROUND - 1.5, -ROUND + .5, d));
}`;

/** A hollow pressed into the counter, with smooth sides. */
export const BASKET = /* glsl */ `
${UNIFORMS}
uniform float u_wall;   // how far in the wall runs before the floor is level
out vec4 color;
${LIGHT}
void main() {
  float d = roundedBox(v_local, u_half, u_radii);
  if (d < -u_wall - 7.) { color = vec4(u_color.rgb + dither(), 1.) * u_color.a * u_opacity; return; }
  float inside = smoothstep(.5, -.5, d * u_dpr);
  vec2 dir = roundedBoxNormal(v_local, u_half, u_radii);
  float t = clamp(1. + d / u_wall, 0., 1.);
  float slope = t * t * .85;
  vec3 tone = u_color.rgb;
  vec3 n = normalize(vec3(-dir * slope, 1.));
  float deep = u_wall * .62;
  float hidden = softShadow(-roundedBox(v_local - vec2(.32, .62) * deep, u_half, u_radii), 1.2 + deep * .9);
  float occlusion = (1. - hidden * mix(.17, .40, u_dark)) * (1. - t * t * .05);
  vec3 albedo = toLinear(tone);
  vec3 c = albedo * arriving(n, albedo, albedo) * pow(vec3(occlusion), 1.25 - .7 * sqrt(albedo));
  float facing = dot(-dir, normalize(LAMP.xy));
  float lip = exp(-max(d, 0.) / 1.2) * (1. - inside);
  vec4 paint = vec4(1.) * lip * max(facing, 0.) * mix(.7, .10, u_dark);
  paint = lay(paint, dusk(), lip * max(-facing, 0.) * mix(.14, .35, u_dark));
  color = lay(paint, toSrgb(clamp(c, 0., 1.)) + dither(), inside * u_color.a) * u_opacity;
}`;

/** A roll of dough lying in a trough, baked more the further along it goes. */
export const ROLL = /* glsl */ `
${UNIFORMS}
uniform vec3 u_pale;
uniform float u_length; // of the whole trough
uniform float u_scored; // 1 for a loaf, slashed along its length before it baked
out vec4 color;
${LIGHT}
void main() {
  float d = roundedBox(v_local, u_half, u_radii);
  float inside = smoothstep(.5, -.5, d * u_dpr);
  float shade = softShadow(roundedBox(v_local - vec2(.7, 1.4), u_half, u_radii), 2.4) * mix(.32, .6, u_dark);
  vec4 paint = vec4(mix(dusk(), u_color.rgb * .5, .35), 1.) * shade;
  if (inside > 0.) {
    float r = min(u_half.x, u_half.y);
    float s = clamp(1. + d / r, 0., 1.) * .93;
    vec3 n = vec3(roundedBoxNormal(v_local, u_half, u_radii) * s, sqrt(1. - s * s));
    float along = (v_local.x + u_half.x) / max(u_length, 1.);
    float blotch = valueNoise(v_scene * .3 + u_id * 9.) - .5;
    vec3 tone = mix(u_pale, u_color.rgb, clamp(smoothstep(0., .85, along) * (1. - .35 * s * s) + blotch * .16, 0., 1.));
    // The slashes: leaf-shaped, aslant, and pale where the crumb has opened.
    float gap = r * 3.6, from = v_local.x + u_half.x;
    float slant = from + v_local.y * .95 + gap * .25;
    float nth = floor(slant / gap);
    float at = (nth + .5) * gap;
    float fits = smoothstep(r * 1.3, r * 1.9, at) * smoothstep(r * 1.3, r * 1.9, 2. * u_half.x - at);
    float reach = v_local.y / (r * .8);
    float wide = r * .35 * sqrt(max(1. - reach * reach, 0.));
    float cut = (slant - at) * .72;
    float opened = smoothstep(.45, -.45, abs(cut) - wide) * step(.02, wide) * fits * u_scored;
    tone = mix(tone, mix(u_pale, u_color.rgb, .12), opened * .85);
    // One lip of it lifts and browns, and shades the crumb beside it.
    float lip = exp(-pow((cut + wide + .5) / .7, 2.)) * fits * u_scored * step(abs(reach), .95);
    n = normalize(n + vec3(-.5, -.4, 0.) * lip);
    tone *= 1. - .28 * lip * smoothstep(.05, .4, along);
    vec3 albedo = toLinear(tone);
    vec3 c = albedo * arriving(n, albedo, albedo * .7) * (1. - .2 * s * s);
    c *= 1. - .22 * opened * smoothstep(wide, -wide, cut);
    c += gleam(n, 14.) * mix(vec3(.12, .105, .08), vec3(.10, .065, .035), u_dark);
    paint = lay(paint, toSrgb(clamp(c, 0., 1.)), inside);
  }
  color = paint * u_opacity;
}`;

/**
 * An oven door: embers behind thick glass in an iron frame. The heat comes up
 * under a pointer, and again when the door is pushed.
 */
export const OVEN = /* glsl */ `
${UNIFORMS}
${SLAB_UNIFORMS}
uniform float u_heat;
uniform float u_frame;  // width of the iron round the glass
uniform vec3 u_iron;
out vec4 color;
${LIGHT}
${SLAB}
void main() {
  vec2 ground = v_local - vec2(0., u_base);
  vec2 face = ground + vec2(0., TILT * u_top);
  vec3 n; float z;
  float cover = meet(face, n, z);
  vec4 under = vec4(0.);
  if (cover < 1.) {
    under = shadeBelow(ground, u_iron);
    // Firelight on the bench in front of it.
    float spill = exp(-max(outline(ground - vec2(0., 3.)), 0.) / (3. + 5. * u_heat)) * smoothstep(-u_half.y, u_half.y, ground.y);
    float lit = spill * mix(.10, .50, u_heat) * (1. - u_disabled);
    under = under * (1. - lit * .7) + vec4(vec3(1., .46, .16) * lit, lit * mix(.8, .35, u_dark));
  }
  if (cover <= 0.) { color = under * u_opacity; return; }
  float inset = -outline(face);
  vec3 iron = toLinear(u_iron * (1. + (valueNoise(v_local * .9 + u_id) - .5) * .10));
  float occlusion = mix(.45, 1., smoothstep(-1.5, 4., z));
  vec3 c = iron * arriving(n, iron, toLinear(u_parentColor.rgb) * .6) * occlusion;
  c += (gleam(n, 10.) * .06 + smoothstep(.98, .8, n.z) * smoothstep(.2, .8, dot(n, LAMP)) * .10) * mix(vec3(1.), vec3(1., .7, .45), u_dark);

  float glass = smoothstep(-.5, .5, (inset - u_frame) * u_dpr);
  if (glass > 0.) {
    float down = clamp(.5 + face.y / (2. * (u_half.y - u_frame)), 0., 1.);
    float bed = valueNoise(vec2(face.x * .11 + u_id, down * 1.6)) * .6 + valueNoise(vec2(face.x * .33 - u_id, down * 3.)) * .4;
    vec3 fire = toLinear(u_color.rgb);
    float hot = smoothstep(.30, 1.15, down + (bed - .5) * .55);
    // Dim behind the words, brightest along the floor of the oven.
    vec3 e = fire * mix(.42, .74, smoothstep(0., .7, down)) * (1. + .30 * u_heat);
    e += vec3(1., .22, .035) * hot * hot * mix(.34, .85, u_heat);
    e *= 1. - .30 * softShadow(-(inset - u_frame) + 1., 5.) * (1. - .5 * down);
    e = mix(e, vec3(dot(e, vec3(.3, .5, .2))) * .8, u_disabled);
    // The glass lies just behind the iron, which shades it from above.
    e *= 1. - .45 * exp(-max(inset - u_frame, 0.) / 1.6) * smoothstep(.6, .1, down);
    c = mix(c, e, glass);
  }
  // The frame's inner edge is lit from the fire.
  float rim = exp(-abs(inset - u_frame + .8) / .8) * (1. - glass);
  c += vec3(1., .30, .07) * rim * mix(.16, .5, u_heat) * (1. - u_disabled);
  color = lay(under, toSrgb(clamp(c, 0., 1.)) + dither(), cover * u_color.a) * u_opacity;
}`;

/**
 * A slice of toast: a flat crumb inside a baked crust, browned where the bars
 * were nearest. \`u_scorch\` browns the middle too, for words burnt into it.
 */
export const SLICE = /* glsl */ `
${UNIFORMS}
${SLAB_UNIFORMS}
uniform vec3 u_crust;
uniform float u_rind;    // width of the crust
uniform float u_scorch;
uniform float u_brown;   // how far its face has browned
out vec4 color;
${LIGHT}
${SLAB}
void main() {
  vec2 ground = v_local - vec2(0., u_base);
  vec2 face = ground + vec2(0., TILT * u_top);
  vec3 n; float z;
  float cover = meet(face, n, z);
  vec4 under = cover < 1. ? shadeBelow(ground, u_crust) : vec4(0.);
  if (cover <= 0.) { color = under * u_opacity; return; }
  float inset = -outline(face);
  // Turned and bent, so the noise shows no grid.
  vec2 at = mat2(.8, .6, -.6, .8) * face + u_id * 17.;
  at += (vec2(valueNoise(at * .06), valueNoise(at * .06 + 40.)) - .5) * 14.;
  float patches = valueNoise(at * .045) * .55 + valueNoise(at * .11) * .3 + valueNoise(at * .3) * .15;
  // Crumb: a few small holes, felt rather than seen.
  float hole = smoothstep(.70, .92, valueNoise(at * .62) * .7 + valueNoise(at * 1.3) * .3);
  // It browns where it was hottest, and never greys.
  vec3 tone = mix(u_color.rgb * 1.02, u_crust, u_brown * smoothstep(.35, .85, patches));
  vec2 from = face / vec2(max(u_half.x * .74, 1.), u_half.y * .80);
  float burnt = exp(-dot(from, from) * 1.2) * (.45 + .9 * valueNoise(at * vec2(.10, .16) + 5.));
  tone = mix(tone, u_crust * .92, min(burnt * .42, .5) * u_scorch);
  tone = mix(tone, u_crust, hole * .16);
  float rind = 1. - smoothstep(u_rind - 1.2, u_rind + 1.4, inset + (valueNoise(at * .22) - .5) * 1.4);
  tone = mix(tone, u_crust, max(rind, smoothstep(.85, .4, n.z)));
  n = normalize(n + vec3(roundedBoxNormal(face, u_half, u_radii) * .16 * rind, 0.));
  vec3 albedo = toLinear(clamp(tone, 0., 1.));
  float occlusion = mix(.62, 1., smoothstep(-1., 4., z));
  vec3 c = albedo * arriving(n, albedo, toLinear(u_parentColor.rgb) * .7) * pow(vec3(occlusion), 1.25 - .8 * sqrt(albedo));
  c *= 1. + .03 * u_hover;
  color = lay(under, toSrgb(clamp(c, 0., 1.)) + dither(), cover * u_color.a) * u_opacity;
}`;

/**
 * A mooncake, turned out of its mould: fluted sides, a rim, and a field that
 * holds a tick, a dimple or a number.
 */
export const MOONCAKE = /* glsl */ `
${UNIFORMS}
uniform float u_round;   // round, or square
uniform float u_flutes;
uniform float u_relief;  // how far the mould has printed
uniform float u_dimple;  // radius of a pressed centre, or none
uniform float u_side;    // how much of its side shows
uniform vec3 u_pale;
uniform vec3 u_char;
out vec4 color;
${LIGHT}
/** Its fluted outline. Flutes meet in a full lobe at a square's corners. */
float cake(vec2 p) {
  float h = min(u_half.x, u_half.y);
  vec2 q = abs(p);
  float at = u_round > .5 ? atan(p.y, p.x) * u_flutes : min(q.x, q.y) / h * 6.2831853 * u_flutes / 8.;
  float base = u_round > .5 ? length(p) - h : roundedBox(p, vec2(h), vec4(h * .30));
  // Round lobes, with a narrow nick between each two.
  return base + (1. - abs(cos(at * .5))) * h * mix(.075, .10, u_round);
}
float height(vec2 p) {
  float i = -cake(p), h = min(u_half.x, u_half.y);
  float up = 1.5 * smoothstep(-.2, h * .20, i);
  float groove = (i - h * .34) / (h * .085);
  up -= .75 * exp(-groove * groove) * u_relief;
  if (u_dimple > 0.) up -= 1.1 * smoothstep(u_dimple + 1.1, u_dimple - .9, length(p)) * u_relief;
  return up;
}
void main() {
  float d = cake(v_local), foot = cake(v_local - vec2(0., u_side));
  float shade = softShadow(cake(v_local - vec2(.5, u_side + 1.)), 2.4) * mix(.26, .5, u_dark);
  vec4 paint = vec4(dusk(), 1.) * shade;
  float side = smoothstep(.5, -.5, min(foot, d) * u_dpr);
  paint = lay(paint, toSrgb(toLinear(mix(u_pale, u_color.rgb, .55)) * mix(.62, .5, u_dark)), side);
  float top = smoothstep(.5, -.5, d * u_dpr);
  if (top > 0.) {
    const vec2 e = vec2(.5, 0.);
    vec2 lean = vec2(height(v_local + e.xy) - height(v_local - e.xy), height(v_local + e.yx) - height(v_local - e.yx));
    vec3 n = normalize(vec3(-lean * .8, 1.));
    float up = height(v_local);
    // What stands highest browned most; the grooves stayed golden.
    vec3 tone = mix(u_pale, u_color.rgb, smoothstep(.35, 1.4, up));
    tone *= 1. + (valueNoise(v_local * .5 + u_id * 3.) - .5) * .06;
    if (u_dimple > 0.) tone = mix(tone, u_char, smoothstep(u_dimple + .5, u_dimple - .5, length(v_local)) * u_relief);
    vec3 albedo = toLinear(tone);
    vec3 c = albedo * arriving(n, albedo, albedo * .8);
    c += (max(gleam(n, 9.) - gleam(vec3(0., 0., 1.), 9.), 0.) + gleam(n, 30.) * .4) * mix(vec3(.16, .14, .10), vec3(.10, .07, .045), u_dark);
    paint = lay(paint, toSrgb(clamp(c, 0., 1.)) + dither(), top);
  }
  color = paint * u_opacity;
}`;
