import {SHAPE_UNIFORMS} from 'astryx-skeuomorphic/scene';

/**
 * One soft light, up and to the left: a kitchen window by day, a lamp at
 * night. A level face is always exactly the colour the theme gave it; only
 * where it turns away does it change.
 */
const LIGHT = /* glsl */ `
const vec3 LAMP = vec3(-.38, -.56, .736);
/** Which way shade falls on a level surface, per pixel of height. */
const vec2 FALL = vec2(.32, .52);

/** Light on a face, where a level one gets one. Soft things let it creep round. */
float lit(vec3 n, float creep) { return max(dot(n, LAMP) + creep, 0.) / (LAMP.z + creep); }
/** The window seen in a face that turns toward it. Nothing on a level one. */
float gleam(vec3 n, float tight) {
  vec3 h = normalize(vec3(-.30, -.46, 1.));
  float level = exp((h.z - 1.) * tight);
  return max(exp((dot(n, h) - 1.) * tight) - level, 0.) / (1. - level);
}
float dither() { return (fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584)))) - .5) / 255.; }
/** Lays a flat colour over premultiplied paint. */
vec4 lay(vec4 under, vec3 ink, float alpha) { return vec4(ink, 1.) * alpha + under * (1. - alpha); }
/** Shade is never black or grey: toffee on cream by day, cocoa at night. */
vec3 dusk() { return mix(vec3(.36, .255, .10), vec3(.045, .025, .012), u_dark); }
/** Butter in shade goes golden, not khaki: it keeps its red the longest. */
vec3 shaded(vec3 albedo, float shade, float soft) {
  shade = shade < 1. ? 1. - (1. - shade) * .78 : shade;
  float gold = soft * clamp((albedo.g - albedo.b) * 1.7, 0., 1.);
  return albedo * pow(vec3(max(shade, .02)), mix(vec3(1.), vec3(.58, .94, 1.45), gold));
}
/** Long, faint passes of a flat knife. */
float spread(vec2 p) {
  p = vec2(p.x * .94 + p.y * .34, p.y * .94 - p.x * .34);
  float bend = valueNoise(p * vec2(.0022, .006)) * 60.;
  return valueNoise(vec2(p.x * .0035, (p.y + bend) * .034)) - .5;
}
`;

/** The page: butter spread thin and smooth. */
export const GROUND = /* glsl */ `
${SHAPE_UNIFORMS}
uniform vec3 u_ground;
out vec4 color;
${LIGHT}
void main() {
  color = vec4(u_ground * (1. + spread(v_scene) * mix(.006, .018, u_dark)) + dither(), 1.);
}`;

/**
 * Anything that stands up: a slab, a pat, a bead of enamel. The face is the
 * component's own box, and its near wall shows below that.
 */
export const SLAB = /* glsl */ `
${SHAPE_UNIFORMS}
uniform float u_wall;    // how much of the near side shows below the face
uniform float u_round;   // how far in the melted shoulder reaches
uniform float u_soft;    // 1 is butter, 0 is enamel
uniform float u_shade;   // how much shade it throws
uniform float u_clear;   // how much light comes through the edges
uniform float u_spread;  // knife marks on the face
uniform vec3 u_side;     // its colour where it is thin
uniform vec3 u_dent;     // where a thumb is, and how far in
uniform vec4 u_line;     // enamel run round the edge
uniform float u_lineWidth;
out vec4 color;
${LIGHT}
float face(vec2 p) { return roundedBox(p, u_half, u_radii); }
/** The face and the wall under it, as one outline. */
float whole(vec2 p, float wall) { return roundedBox(p - vec2(0., wall * .5), u_half + vec2(0., wall * .5), u_radii); }
void main() {
  vec2 p = v_local;
  // Cut by hand, so its foot is not quite straight.
  float wander = u_soft * (valueNoise(vec2(p.x * .011 + u_id * 3.7, u_id)) - .5) * min(u_wall * .30, 1.);
  float wall = max(u_wall + wander, 0.);
  float d = whole(p, wall);
  float cover = smoothstep(.5, -.5, d * u_dpr);

  vec4 under = vec4(0.);
  if (cover < 1.) {
    vec2 foot = p - vec2(0., wall);
    float h = max(u_wall, .8);
    float touch = softShadow(whole(p - FALL * h * .35, wall), 1. + h * .35) * .30;
    float thrown = softShadow(whole(p - FALL * h * 1.4, wall) + h * .2, 1.5 + h * 1.3) * .17;
    float shade = 1. - (1. - touch) * (1. - thrown);
    shade = clamp(shade * u_shade * mix(1., 1.9, u_dark), 0., .85);
    // Light that has been through the slab leaves some of its colour close by.
    float glow = exp(-max(d, 0.) / 2.5) * u_clear * .45;
    under = vec4(mix(dusk(), u_side * mix(.80, .45, u_dark), glow), 1.) * shade;
  }
  if (cover <= 0.) { color = under * u_opacity; return; }

  float inset = -face(p);
  vec3 tone = u_color.rgb * (1. + spread(v_scene + u_id * 71.) * u_spread);
  // A thumbprint: a round hollow, with what it pushed out standing round it.
  vec3 print = vec3(0., 0., 1.);
  float well = 0.;
  if (u_dent.z > 0.) {
    vec2 to = p - u_dent.xy;
    float r2 = dot(to, to) / 170.;
    well = (1. - r2 * .55) * exp(-r2 * .8) * u_dent.z;
    print.xy = -to * .070 * (1.35 - r2 * .44) * exp(-r2 * .8) * u_dent.z;
  }
  bool isLevel = inset > u_round + 1. && u_dent.z <= 0.;
  if (isLevel && u_line.a <= 0.) {
    color = vec4(tone * (1. + .018 * u_hover) + dither(), 1.) * u_color.a * u_opacity;
    return;
  }

  // From the level top, over the shoulder, and down the wall.
  vec2 out2 = roundedBoxNormal(p, u_half, u_radii);
  float t = clamp(1. - inset / u_round, 0., 1.);
  float turn = t * t * (1.6 - .6 * t) * mix(.80, .72, u_soft);
  float down = clamp(-inset / max(wall, .5), 0., 1.);
  if (inset < 0.) turn = mix(turn, 1.25, smoothstep(0., .5, down));
  vec3 n = normalize(vec3(out2 * sin(turn) + print.xy, cos(turn)));

  // The way through is shortest at the edge, and light comes out there coloured.
  float thin = smoothstep(.10, 1.15, turn);
  vec3 albedo = toLinear(clamp(mix(tone, u_side, max(thin * mix(.75, .96, u_soft), well * .45)), 0., 1.));
  float creep = mix(.30, .95, u_soft);
  float l = lit(n, creep);
  float sky = .5 + .5 * n.z;
  float shade = mix(l * .74 + sky * .26, 1., u_soft * .10);
  // Shaded butter does not go grey: it glows from the far side.
  vec3 c = shaded(albedo, shade, u_soft);
  float through = max(dot(normalize(out2 + 1e-4), -normalize(LAMP.xy)), 0.) * thin;
  c += toLinear(u_side) * through * u_clear * mix(.14, .22, u_dark);
  // Its very foot is in its own shade.
  c = shaded(c, 1. - mix(.22, .24, u_soft) * smoothstep(.35, 1., down) * step(0., -inset), u_soft);
  c = shaded(c, 1. - well * mix(.10, .22, u_dark) * u_soft, u_soft);

  float satin = gleam(n, 7.) * mix(.05, .10, u_soft) + gleam(n, 40.) * mix(.30, .07, u_soft);
  // What is dark takes in the light it is given.
  satin *= .35 + .65 * smoothstep(.0, .12, dot(albedo, vec3(.3, .6, .1)));
  c += satin * mix(vec3(1., .99, .95), vec3(1., .80, .50) * .55, u_dark) * (1. - .8 * u_disabled);
  vec3 paint = toSrgb(clamp(c, 0., 1.)) * (1. + .018 * u_hover * (1. - thin));

  if (u_line.a > 0.) {
    // Enamel lies on top in a low bead, inside the edge of the face.
    float edge = -face(p);
    float across = (edge - u_lineWidth * .5) / (u_lineWidth * .5);
    float on = smoothstep(.5, -.5, (abs(edge - u_lineWidth * .5) - u_lineWidth * .5) * u_dpr) * u_line.a;
    vec3 bead = normalize(vec3(-out2 * clamp(across, -1., 1.) * .8, 1.));
    vec3 ink = toLinear(u_line.rgb) * mix(1., lit(bead, .6), .5) + gleam(bead, 20.) * .10 * mix(vec3(1.), vec3(1., .85, .6), u_dark);
    float below = smoothstep(u_lineWidth + 2., u_lineWidth, edge + dot(out2, FALL)) * (1. - on);
    paint = mix(paint * (1. - .10 * below * u_line.a), toSrgb(clamp(ink, 0., 1.)), on);
  }
  color = lay(under, paint + dither(), cover * u_color.a) * u_opacity;
}`;

/** A hollow scooped with a warm spoon: smooth, with a little pushed up round it. */
export const SCOOP = /* glsl */ `
${SHAPE_UNIFORMS}
uniform float u_deep;  // how far in the wall runs before the floor is level
uniform vec3 u_side;
uniform float u_wet;   // lined with enamel
out vec4 color;
${LIGHT}
void main() {
  float d = roundedBox(v_local, u_half, u_radii);
  if (d < -u_deep - 9.) { color = vec4(u_color.rgb + dither(), 1.) * u_color.a * u_opacity; return; }
  float inside = smoothstep(.5, -.5, d * u_dpr);
  vec2 out2 = roundedBoxNormal(v_local, u_half, u_radii);
  float t = clamp(1. + d / u_deep, 0., 1.);
  float turn = t * t * .95;
  vec3 n = normalize(vec3(-out2 * sin(turn), cos(turn)));
  // The lip on the lamp's side shades the floor beside it.
  float hidden = softShadow(-roundedBox(v_local - FALL * u_deep * .75, u_half, u_radii), 1. + u_deep * .8);
  vec3 tone = mix(u_color.rgb, u_side, t * t * .62 * (1. - u_wet));
  vec3 albedo = toLinear(tone);
  float shade = (lit(n, .7) * .72 + .28) * (1. - hidden * mix(.20, .55, u_dark));
  vec3 c = shaded(albedo, shade, 1. - u_wet);
  c += gleam(n, 26.) * u_wet * .16;

  // The lip: lit on its far side from the lamp, shaded on the near one.
  float facing = dot(out2, -normalize(LAMP.xy));
  float lip = exp(-max(d, 0.) / 1.1) * (1. - inside);
  vec4 paint = lay(vec4(0.), mix(vec3(1.), vec3(.99, .90, .62), u_dark), lip * max(facing, 0.) * mix(.85, .26, u_dark));
  paint = lay(paint, dusk(), lip * mix(.13, .25, u_dark) * (1. - max(facing, 0.) * .6));
  color = lay(paint, toSrgb(clamp(c, 0., 1.)) + dither(), inside * u_color.a) * u_opacity;
}`;

/** The knob of a butter dish by day, and a ball of butter at night. */
export const KNOB = /* glsl */ `
${SHAPE_UNIFORMS}
uniform float u_soft;
uniform float u_collar;  // 1 where it has a turned foot
uniform vec3 u_side;
out vec4 color;
${LIGHT}
void main() {
  float r = min(u_half.x, u_half.y);
  float d = roundedBox(v_local, u_half, u_radii);
  float cover = smoothstep(.5, -.5, d * u_dpr);
  float near = softShadow(roundedBox(v_local - FALL * 2.2, u_half, u_radii), 2.6) * .34;
  float far = softShadow(roundedBox(v_local - FALL * 6., u_half, u_radii) + 1., 6.) * .16;
  vec4 under = vec4(dusk(), 1.) * min((1. - (1. - near) * (1. - far)) * mix(1., 1.7, u_dark), .85);
  if (cover <= 0.) { color = under * u_opacity; return; }
  vec2 out2 = roundedBoxNormal(v_local, u_half, u_radii);
  float s = clamp(1. + d / r, 0., 1.);
  float neck = mix(1.001, .74, u_collar);
  float isTop = smoothstep(.5, -.5, (s - neck) * r * u_dpr);
  float over = s / neck;
  float turn = isTop > .5 ? over * over * mix(.95, 1.05, u_soft) : mix(.12, .95, smoothstep(.80, 1., s));
  vec3 n = normalize(vec3(out2 * sin(turn), cos(turn)));
  float thin = smoothstep(.35, 1., s);
  vec3 albedo = toLinear(mix(u_color.rgb, u_side, thin * .8));
  float shade = lit(n, mix(.42, .9, u_soft)) * .76 + .24 * (.5 + .5 * n.z);
  vec3 c = albedo * shade;
  // Where the ball meets its collar.
  c *= 1. - .30 * u_collar * exp(-abs(s - neck) * r / .8);
  c += (gleam(n, 10.) * .07 + gleam(n, 55.) * mix(.38, .10, u_soft)) * mix(vec3(1.), vec3(1., .88, .66), u_dark);
  color = lay(under, toSrgb(clamp(c, 0., 1.)) * (1. + .03 * u_hover) + dither(), cover * u_color.a) * u_opacity;
}`;

/**
 * A stick of butter in waxed paper. The paper is milky where it stands off the
 * butter and clear where it lies on it, its two short ends are folded over in
 * a flap, and whatever is on it is printed: a thin ink, that the butter warms.
 */
export const WRAP = /* glsl */ `
${SHAPE_UNIFORMS}
uniform float u_wall;
uniform float u_shade;
uniform float u_ends;     // how far the folded ends reach in
uniform vec3 u_side;      // butter where it is thin
uniform vec3 u_butter;    // butter seen through clear paper
uniform vec3 u_paper;     // the paper where nothing touches it
uniform vec4 u_ink;       // a solid print over the whole wrapper
uniform vec4 u_line;      // or a printed rule
uniform vec4 u_dent;      // where a thumb is, how far in, and how far the sides give
uniform vec2 u_melt;      // how wide the butter has melted, and how clear that is
uniform float u_crease;   // how far the paper has gathered round the thumb
uniform vec2 u_joined;
out vec4 color;
${LIGHT}
float grain(vec2 p) { return valueNoise(p + u_id * 13.7); }

/** Crumpled paper is small flat faces. Gives the slope of this one, and how near its fold is. */
vec3 facet(vec2 p, float size) {
  p = p / size + u_id * 5.3;
  p += (vec2(valueNoise(p * .8), valueNoise(p * .8 + 40.)) - .5) * .9;
  vec2 cell = floor(p), at = p - cell, one = vec2(0.), two = vec2(0.);
  float first = 9., second = 9.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(x, y), c = cell + g;
    vec2 seed = vec2(hash(c), hash(c + 71.3));
    vec2 to = g + seed - at;
    float d = dot(to, to);
    vec2 slope = vec2(hash(c + 19.1), hash(c + 53.7)) - .5;
    if (d < first) { second = first; two = one; first = d; one = slope; }
    else if (d < second) { second = d; two = slope; }
  }
  float fold = (sqrt(second) - sqrt(first)) * size;
  return vec3(mix((one + two) * .5, one, smoothstep(0., 1.1, fold)), fold);
}
/** Signed distance to a line through a and b, and how far along it p is. */
vec2 along(vec2 p, vec2 a, vec2 b) {
  vec2 way = b - a; float len = length(way); way /= len;
  vec2 to = p - a;
  return vec2(dot(to, vec2(-way.y, way.x)), dot(to, way) / len);
}

void main() {
  vec2 p = v_local;
  vec2 fromThumb = p - u_dent.xy;
  float reach = length(fromThumb);

  // The sides give a little beside the thumb. A joined one cannot.
  vec2 seam = mix(vec2(1.), smoothstep(vec2(0.), vec2(14.), vec2(p.x + u_half.x, u_half.x - p.x)), u_joined);
  float bulge = u_dent.w * exp(-reach * reach / 1500.) * seam.x * seam.y;
  float isBlock = 1. - max(u_joined.x, u_joined.y);
  vec2 grown = u_half + vec2(0., u_wall * .5);
  vec2 low = p - vec2(0., u_wall * .5);
  // A wrapped end is never quite square.
  float wander = (grain(vec2(p.y * .13, sign(p.x) * 9.)) - .5) * 1.1 * smoothstep(u_half.x - 6., u_half.x, abs(p.x)) * isBlock;
  float d = roundedBox(low, grown, u_radii) - bulge + max(wander, 0.);
  float cover = smoothstep(.5, -.5, d * u_dpr);

  vec4 under = vec4(0.);
  if (cover < 1.) {
    float h = max(u_wall, .8);
    vec2 more = vec2(u_joined.x + u_joined.y, 0.) * 12.;
    vec2 off = low - vec2(u_joined.y - u_joined.x, 0.) * 12.;
    float touch = softShadow(roundedBox(off - FALL * h * .35, grown + more, u_radii) - bulge, 1. + h * .35) * .30;
    float thrown = softShadow(roundedBox(off - FALL * h * 1.4, grown + more, u_radii) - bulge + h * .2, 1.5 + h * 1.3) * .17;
    float shade = clamp((1. - (1. - touch) * (1. - thrown)) * u_shade * mix(1., 1.9, u_dark), 0., .85);
    float glow = exp(-max(d, 0.) / 2.5) * .4;
    under = vec4(mix(dusk(), u_side * mix(.80, .45, u_dark), glow), 1.) * shade;
  }
  if (cover <= 0.) { color = under * u_opacity; return; }

  float inset = bulge - roundedBox(p, u_half, u_radii);
  vec2 outward = roundedBoxNormal(p, u_half, u_radii);
  float down = clamp(-inset / max(u_wall, .5), 0., 1.);
  float isWall = smoothstep(.4, -.4, inset * u_dpr);

  // ---- The folds ---------------------------------------------------------
  vec2 side = p.x > 0. ? vec2(u_joined.y, 1.) : vec2(u_joined.x, -1.);
  float hasEnd = (1. - side.x) * step(.5, u_ends);
  vec2 q = vec2(u_half.x - abs(p.x), p.y);           // in from the nearest end
  float tall = u_half.y;
  // The paper is folded over the end and laid down, a little askew: one cut
  // edge across the pat, and one corner tucked in under it. Left and right
  // lean opposite ways, as they do when one pair of hands folds both.
  float r1 = hash(vec2(u_id, side.y + 3.)), r2 = hash(vec2(u_id + 9., side.y + 3.));
  float lean = side.y * mix(.10, .20, r1);
  float cut = u_ends + mix(-.8, .8, r2) + p.y * lean;
  float flap = cut - q.x;
  float onFlap = smoothstep(-.5, .5, flap * u_dpr) * hasEnd * (1. - isWall);
  // It lies on the sheet, so it throws a little shade there.
  float hem = u_ends + mix(-.8, .8, r2) + (p.y - FALL.y * 1.5) * lean - (q.x + side.y * FALL.x * 1.5) + .7;
  float tucked = smoothstep(-2.6, .6, hem) * (1. - onFlap) * hasEnd * (1. - isWall);
  float corner = side.y * sign(p.y) > 0. ? 1. : 0.;   // the corner under the wide side
  vec2 tuckLine = along(vec2(q.x, tall - abs(p.y)), vec2(-1., mix(11., 15., r1)), vec2(cut + 1.5, 1.));
  float tuck = -tuckLine.x;
  float inTuck = smoothstep(-.5, .5, tuck * u_dpr) * corner * onFlap;

  // The middle lies flat, so the words have quiet paper behind them.
  float quiet = smoothstep(u_ends - 1., u_ends + 7., q.x + side.x * 40.) * smoothstep(3., 10., tall - abs(p.y));
  float rough = mix(1., .20, quiet);
  vec3 small = facet(p, 9.5);
  vec3 large = facet(p * vec2(.75, 1.15) + 300., 21.);
  vec2 slope = (small.xy * .30 + large.xy * .34) * rough;
  float fold = (1. - smoothstep(.0, 1.0, small.z)) * .6 + (1. - smoothstep(.0, 1.2, large.z)) * .8;
  fold *= mix(1., .10, quiet) * smoothstep(.35, .7, grain(p * .09 + 7.));

  // Pulled in from the corners of each flap, where the paper is tightest.
  float pull = 0.;
  if (hasEnd > 0.) for (int i = 0; i < 4; i++) {
    float k = float(i);
    float up = i < 2 ? -1. : 1.;
    float r = hash(vec2(u_id + k * 3.1, side.y * 2. + k));
    vec2 a = vec2(u_ends - 2., up * (tall - (mod(k, 2.) < .5 ? 3.5 : 8.) - 2. * r));
    vec2 b = a + vec2(10. + 20. * r, up * (mod(k, 2.) < .5 ? .5 : 3.5) * (r - .1));
    vec2 l = along(q, a, b);
    float fade = smoothstep(-.05, .1, l.y) * smoothstep(1., .25, l.y);
    float w = l.x * up;
    pull += (exp(-w * w * 2.2) - .8 * exp(-(w - 1.1) * (w - 1.1) * 1.6)) * fade * (.6 + .4 * r);
  }

  // Pale words need what is behind them to stay dark, so the light keeps off it.
  float hush = quiet * max(u_dark, step(.01, u_ink.a));

  // Under a thumb the paper gathers in pleats that all point at it.
  float pleat = 0.;
  if (u_crease > 0.) {
    float angle = atan(fromThumb.y, fromThumb.x);
    // Eleven round the circle, unevenly spaced, and running straight out.
    float turn = angle * 1.7507 + sin(angle * 2. + u_id) * .45 + sin(angle * 3. - u_id * 2.) * .35;
    float saw = fract(turn);
    float pleatEdge = min(saw, 1. - saw) * reach / 1.7507;
    float ring = smoothstep(8., 17., reach) * exp(-max(reach - 15., 0.) / mix(9., 15., hash(vec2(floor(turn), u_id))));
    float isIn = ring * u_crease * (1. - .6 * hush) * step(.30, hash(vec2(floor(turn) + 3., u_id + 5.)));
    vec2 tangent = vec2(-fromThumb.y, fromThumb.x) / max(reach, 1.);
    slope += tangent * (saw < .30 ? .46 : -.16) * mix(mix(1., .35, u_dark), .5, step(.01, u_ink.a)) * isIn * smoothstep(0., 1., pleatEdge * u_dpr);
    pleat = (1. - smoothstep(.0, .9, pleatEdge)) * isIn;
  }
  vec2 dish = -fromThumb * .052 * (1.35 - reach * reach / 380.) * exp(-reach * reach / 230.) * u_dent.z * (1. - .62 * hush);
  float well = exp(-reach * reach / 260.) * u_dent.z;

  // ---- What touches ------------------------------------------------------
  vec2 bent = mat2(.88, .47, -.47, .88) * p + (vec2(grain(p * .06 + 3.), grain(p * .06 + 57.)) - .5) * 22.;
  float touch = smoothstep(.40, .60, grain(bent * vec2(.034, .055)) * .66 + grain(bent * .11 + 31.) * .34);
  touch = mix(.30, .95, touch) * smoothstep(0., 5., inset) * (1. - .5 * min(fold, 1.));
  touch = max(touch, well * .9);
  // Melted butter soaks the paper, up to a wavering line.
  float wet = 0., brim = 0.;
  if (u_melt.y > 0.) {
    float angle = atan(fromThumb.y, fromThumb.x);
    float line = u_melt.x * (1. + (valueNoise(vec2(cos(angle), sin(angle)) * 1.7 + u_id + 20.) - .5) * .34) - length(fromThumb * vec2(.86, 1.1));
    wet = smoothstep(-1.2, 1.2, line) * u_melt.y;
    brim = exp(-abs(line - .6) / .9) * u_melt.y;
  }
  float milk = mix(.86, .30, touch);
  milk = mix(milk, .06, wet * .85);
  milk = mix(milk, .93 - inTuck * .20, onFlap * (1. - .35 * wet));
  milk = max(milk, max(min(fold, 1.) * .8, pleat * .85) * (1. - .5 * wet));

  // At night the words are the light thing, so the paper behind them is not.
  milk *= 1. - .40 * quiet * u_dark * (1. - onFlap);

  // ---- Its light ---------------------------------------------------------
  float t = clamp(1. - inset / 4.6, 0., 1.);
  float turn = t * t * (1.6 - .6 * t) * .66;
  if (inset < 0.) turn = mix(turn, 1.22, smoothstep(0., .45, down));
  vec3 n = normalize(vec3(outward * sin(turn) + slope * (1. - .45 * wet) + dish, cos(turn)));

  vec3 butterTone = mix(u_butter, u_side, max(smoothstep(.25, 1.1, turn) * .8, max(wet * .42, brim * .7)));
  vec3 tone = mix(butterTone, u_paper, milk * mix(1., .55, isWall));

  // ---- The print ---------------------------------------------------------
  // Thin ink: a little uneven, and scuffed off along the folds.
  float press = grain(p * .21 + 90.) * .6 + grain(p * vec2(.9, .5)) * .4;
  float scuff = clamp(fold * .45 + max(pull, 0.) * .30 + pleat * .30, 0., .7);
  vec4 ink = vec4(0.);
  if (u_ink.a > 0.) {
    float margin = smoothstep(.6, 2.2, inset);
    float density = mix(.945, .99, press) * margin * (1. - scuff * .8);
    // The flap shows its edge: bare paper, one thread wide.
    density *= 1. - .60 * smoothstep(.9, .3, abs(flap - .4)) * hasEnd * onFlap;
    ink = vec4(u_ink.rgb, density * u_ink.a);
  } else if (u_line.a > 0.) {
    float edge = -roundedBox(p + vec2(4. * (u_joined.x - u_joined.y), 0.), u_half + vec2(4. * (u_joined.x + u_joined.y), 0.), u_radii);
      float broad = smoothstep(.5, -.5, (abs(edge - 1.5) - .75) * u_dpr);
    float fine = smoothstep(.5, -.5, (abs(edge - 3.9) - .28) * u_dpr) * .55;
    // Sticks cut from one length share a printed line.
    vec2 cut = vec2(p.x + u_half.x, u_half.x - p.x);
    float split = max(u_joined.x * step(cut.x, .75), u_joined.y * step(cut.y, .75));
    fine *= 1. - onFlap * .6;
    ink = vec4(u_line.rgb, max(max(broad, fine), split * (1. - isWall)) * mix(.66, .96, press) * (1. - scuff * .55) * u_line.a);
  }
  vec3 stained = mix(ink.rgb, ink.rgb * mix(vec3(1.), tone, .75), mix(.35, .15, u_dark));
  // Where the butter is close behind it, the ink is deeper.
  stained *= 1. - .05 * quiet * step(.01, u_ink.a);
  stained *= mix(1.02, .975, touch * (1. - onFlap));
  tone = mix(tone, stained, ink.a);

  float isInked = u_ink.a > 0. ? ink.a : 0.;
  vec3 albedo = toLinear(clamp(tone, 0., 1.));
  float shade = lit(n, mix(.55, .75, 1. - isInked)) * .80 + (.5 + .5 * n.z) * .20;
  float gold = 1. - isInked;
  vec3 c = shaded(albedo, shade, gold);
  // Light comes back out through the edge that is away from the lamp.
  float through = max(dot(outward, -normalize(LAMP.xy)), 0.) * smoothstep(.15, 1.1, turn);
  c += toLinear(u_side) * through * mix(.13, .20, u_dark) * mix(1., .35, isInked);
  c = shaded(c, 1. - .22 * smoothstep(.35, 1., down) * isWall, gold);
  c = shaded(c, 1. - tucked * mix(.24, .40, u_dark), gold);
  c = shaded(c, 1. - (inTuck * .09 + smoothstep(3.5, 0., tuck) * inTuck * .10) * mix(1., 1.6, u_dark), gold);
  c = shaded(c, 1. - well * mix(.07, .16, u_dark), gold);
  c = shaded(c, 1. - brim * .10, gold);
  c = shaded(c, 1. - clamp(-pull, 0., 1.) * mix(.16, .22, u_dark) * (1. - onFlap), gold);

  // Wax: a wide soft light, broken by the folds. Where it is wet, a closer one.
  float across = dot(p, normalize(vec2(.55, .84)));
  float window = exp(-pow((across + tall * .55) / (tall * .62), 2.)) * .5 + .5 * exp(-pow((across - u_half.x * .75) / 9., 2.));
  float sheen = gleam(n, 9.) * .20 + window * mix(.030, mix(.060, .018, quiet), isInked) * (1. + dot(slope, LAMP.xy) * 5.);
  float wetSheen = (gleam(n, 34.) * .34 + gleam(n, 160.) * .22) * mix(mix(1., .40, u_dark), .45, isInked) + brim * max(dot(-fromThumb / max(reach, 1.), LAMP.xy), 0.) * .30;
  sheen = max(sheen, 0.) + wetSheen * wet * (1. - .88 * hush);
  // The cut edge of the flap catches the light, and so does the tuck's fold.
  float edgeLight = (smoothstep(1.0, .2, abs(flap - .45)) * onFlap * mix(.30, .16, isInked) + smoothstep(1.1, .1, abs(tuck)) * corner * onFlap * .16);
  sheen += edgeLight * mix(.6, .30, u_dark) + clamp(pull, 0., 1.) * mix(.17, .11, u_dark) + fold * .05 + pleat * mix(.16, .04, max(u_dark, isInked)) * (1. - .88 * hush) + onFlap * isInked * (.035 - inTuck * .03);
  c += max(sheen, 0.) * mix(vec3(1., .995, .97), vec3(1., .84, .58) * .62, u_dark) * (1. - .6 * u_disabled);

  vec3 paint = toSrgb(clamp(c, 0., 1.)) * (1. + .018 * u_hover);
  color = lay(under, paint + dither(), cover * u_color.a) * u_opacity;
}`;
