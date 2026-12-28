import {SHAPE_UNIFORMS} from 'astryx-skeuomorphic/scene';

/**
 * Porcelain under clear glaze, in linear light.
 *
 * Each part gives a slope, how thick its glaze lies and how much light its
 * wall lets through; everything seen follows from those. By day the light is a
 * window up and to the left; after dark that is only a faint reflection. A
 * second light stands behind the wall and shows where it is pierced.
 */
const PORCELAIN = /* glsl */ `
const vec3 WINDOW = vec3(-.42, -.62, .663);
/** Lamplight through bare porcelain: milk with a drop of cream. */
const vec3 LAMP = vec3(.98, .92, .8);
/** Thin cobalt, by day: the edge of everything that is lit. */
const vec3 WASH = vec3(.27, .37, .56);
/** The same lying deeper, where white has to show on it. */
const vec3 DEEP = vec3(.135, .205, .36);
/** That light in this part, once a coloured glaze has filtered it. */
vec3 lamp = LAMP;
uniform vec3 u_light; // where the light behind is, and how wide
uniform float u_still; // 1 for the same light everywhere, under reduced motion
/** Which way shadows fall. */
const vec2 FALL = vec2(.45, .9);

/** How bright the window is in this part, and how far along it we are looking. */
float gloss = 1., along = 0.;

/**
 * How much of the light behind reaches this point of the scene. It is a slant
 * beam that keeps its place in the window, so parts pass it as they scroll.
 */
float beam(vec2 at) {
  float off = dot(at - u_light.xy, vec2(.47, .883)) / u_light.z;
  return mix(exp(-off * off), .45, u_still);
}

/** The window as the glaze reflects it, for a surface leaning by this slope. */
float window(vec2 slope, float soft) {
  // Broad enough that a straight edge still catches one side of it.
  // It is near, so along a straight edge it comes and goes.
  vec2 q = abs(slope + vec2(along, 0.) - vec2(-.3, -.42));
  return smoothstep(.31 + soft * 3., .31 - soft * 3., q.x) * smoothstep(.24 + soft * 1.6, .24 - soft * 1.6, q.y);
}

/**
 * base   the wall under the glaze, linear
 * slope  how the surface leans, 0 when it faces us
 * pool   extra depth of glaze: it has a faint blue-green colour of its own
 * thin   0 for a full wall, 1 where light comes straight through
 */
vec3 porcelain(vec3 base, vec2 slope, float pool, float thin, float dark) {
  vec3 n = normalize(vec3(slope, 1.));
  float facing = dot(n, WINDOW) / WINDOW.z;
  // Light goes in and scatters, so shade on porcelain is shallow and soft.
  float lit = clamp(1. + (facing - 1.) * mix(.34, .3, dark), .5, 1.2);
  vec3 c = base * lit * exp(-max(pool, 0.) * vec3(.14, .095, .05) * (1. - dark));
  float edge = 1. - n.z;
  float fresnel = .04 + .96 * edge * edge * edge * edge * edge;
  float up = smoothstep(-1.2, 1.2, -dot(slope, vec2(.55, .84)));
  c = mix(c, mix(vec3(.42, .4, .37), vec3(.95, .98, 1.), up) * mix(1., .16, dark), (fresnel - .04) * .8);
  c += gloss * window(slope, .07) * mix(vec3(.34), vec3(.05, .062, .08), dark);
  c += thin * mix(vec3(.05, .055, .05), lamp * .42, dark);
  return c;
}

/** Half a level of noise, so long soft gradients do not show as bands. */
float dither(vec2 scene) {
  vec2 p = floor(scene * 2.);
  return (hash(p) + hash(p + 71.3) - 1.) / 255.;
}
/** Lays a linear colour over premultiplied sRGB paint. */
vec4 lay(vec4 under, vec3 ink, float alpha) {
  return vec4(toSrgb(ink), 1.) * alpha + under * (1. - alpha);
}
/** Adds light to what is behind, without covering it. */
vec4 shine(vec4 under, vec3 light) { return under + vec4(light, 0.); }

/** Distance to one grain: a leaf, long axis y, pointed but not sharp. */
float grain(vec2 p, vec2 size) {
  float v = p.y / size.y;
  float d = (abs(p.x) - size.x * (1. - v * v)) / sqrt(1. + 4. * size.x * size.x * v * v / (size.y * size.y));
  return max(d, abs(p.y) - size.y * .94);
}

/**
 * A grain: a soft-edged place where the wall is thin and filled with glaze. It
 * is all one change of tone, strongest in the middle, with no line round it.
 * lit 0 to 1: unlit it is a faint dimple, lit it glows with the light behind.
 */
vec3 pierce(vec3 wall, vec2 p, float d, vec2 size, float lit, vec3 tint, float dark) {
  float k = smoothstep(.9, -size.x * .8, d);
  float shade = dot(p / size, FALL);
  vec3 hue = tint / max(tint.r, max(tint.g, tint.b));
  vec3 dimple = wall * mix(vec3(.915, .93, .935), vec3(1.13), dark) * (1. + .05 * shade);
  // Glaze deepens the colour towards the edge, over the whole width of it.
  vec3 day = mix(mix(wall, hue, .5), mix(vec3(1.), hue, .16) * 1.02, k * k);
  vec3 night = mix(tint * .5, tint * 1.12 + .06, k * k) * .62;
  vec3 c = mix(wall, mix(dimple, mix(day, night, dark), lit), k);
  // Its light creeps a little way into the wall around it.
  return c + exp(-max(d, 0.) * .55) * (1. - k) * lit * tint * mix(.02, .09, dark);
}

/**
 * A chosen place: the wall is thin there and the light comes through it,
 * brightest in the middle, over glaze that lies deeper towards the edge.
 * ink   the glaze painted there, seen by day
 * tint  what colours the lamplight after dark, white for none
 * pale  1 for clear glaze and no ink, to write dark on
 * power how bright its middle is: times the ink by day, 1 for full after dark
 * d is the distance inside its edge, reach how far that can go, n outwards.
 */
vec3 glowing(vec3 ink, vec3 tint, float pale, float power, float d, float reach, vec2 n, vec2 at, float behind, float dark) {
  // Unevenness as wide as the place is, or a narrow one would look brushed.
  float uneven = valueNoise(at * .3 / reach + 7.) - .5;
  float middle = smoothstep(-.1, 1., d / reach + uneven * mix(.08, .28, smoothstep(5., 12., reach)));
  vec3 body = mix(mix(ink * .92, vec3(.63, .71, .83), pale), vec3(.44, .47, .43) * tint * power, dark);
  // Light through a glaze thins its colour as well as brightening it.
  vec3 thinned = mix(ink, vec3(dot(ink, vec3(.21, .72, .07))), .22) * power;
  vec3 core = mix(mix(thinned, vec3(.965, .98, 1.), pale), vec3(.87, .85, .74) * tint * power, dark);
  vec3 c = mix(body, core, middle) * mix(mix(.97, .88, dark), mix(1.03, 1.06, dark), behind) * (1. + .08 * uneven);
  c *= mix(mix(mix(.86, 1., pale), .7, dark), 1., smoothstep(0., reach * .4, d));
  // Clear glaze gathers at the edge, and there it has a colour.
  c = mix(c, WASH, pale * (1. - dark) * (1. - smoothstep(.9, min(reach * .5, 6.), d)));
  float u = clamp(1. - d / min(reach, 7.), 0., .97);
  return c + window(n * u * u, .1) * mix(.07, .03, dark);
}
/** Lamplight from a chosen place on what is round it, after dark. */
vec3 spill(float d, float dark) { return LAMP * .07 * dark * exp(-max(d, 0.) / 4.5); }
`;

export const GROUND = /* glsl */ `
${PORCELAIN}
uniform vec3 u_ground;
uniform float u_dark, u_sceneWidth;
in vec2 v_scene;
out vec4 color;
void main() {
  // A plain matte table: brighter towards the window, and nothing else.
  float away = v_scene.x / max(u_sceneWidth, 900.) * .6 + (1. - exp(-max(v_scene.y, 0.) / 1100.)) * .5;
  float light = mix(mix(1.012, .982, away), mix(1.08, .92, away), u_dark);
  color = vec4(u_ground * light + dither(v_scene), 1.);
}`;

/** Plates: a rolled lip, a flat rim that may be pierced, and a shallow well. */
export const PLATE = /* glsl */ `
${SHAPE_UNIFORMS}
${PORCELAIN}
uniform float u_rim;     // width of the rim, 0 for a plain slip
uniform float u_pierced; // how open the grains are, 0 to 1
uniform float u_line;    // how strong the painted line is
uniform float u_lit;     // light behind the whole of it, wherever it stands
uniform vec3 u_cobalt;
uniform vec3 u_tint; // the glaze in its grains
out vec4 color;
float box(vec2 shift) { return roundedBox(v_local - shift, u_half, u_radii); }
void main() {
  float px = .5 / u_dpr;
  float d = box(vec2(0.)), t = -d;
  vec3 base = toLinear(u_color.rgb);
  float down = u_press;
  along = v_local.x / 620.;
  gloss = mix(.36, .2, u_dark);
  if (t > u_rim + 14.) {
    color = vec4(toSrgb(porcelain(base, vec2(0.), 0., 0., u_dark)) + dither(v_scene), 1.) * u_color.a * u_opacity;
    return;
  }
  float lift = 1. - .6 * down;
  // The plate is a few pixels thick and stands on a foot, so its shade is close.
  float contact = softShadow(box(FALL * 1.2 * lift), 1.7) * .3;
  float near = softShadow(box(FALL * mix(3.2, 2.4, u_dark) * lift), mix(5.5, 3., u_dark) * lift) * .17;
  float wide = softShadow(box(FALL * 6. * lift) + 2., 13.) * .07;
  float shade = 1. - (1. - contact) * (1. - near) * (1. - wide);
  // On a dark table only the close shade shows; a wide one is a smudge.
  shade = mix(shade, min((1. - (1. - contact) * (1. - near)) * 1.8, .8), u_dark);
  vec4 paint = vec4(mix(vec3(.13, .19, .215), vec3(.012, .013, .018), u_dark), 1.) * shade;
  // Lamplight that came through the lip and fell on the table.
  float behind = max(beam(v_scene), max(.7 * u_line, u_lit));
  lamp = mix(LAMP, u_tint, .6);
  paint = shine(paint, lamp * exp(-max(d, 0.) / 3.5) * .05 * u_dark * behind);

  if (d < 1.) {
    vec2 n = roundedBoxNormal(v_local, u_half, u_radii);
    float lip = u_rim > 0. ? 3.4 : 3.;
    float u = clamp(1. - t / lip, 0., .985);
    float slope = .8 * u / sqrt(1. - u * u) * u;
    // Down from the rim into the middle, over a soft step.
    // After dark a soft one reads as a smudge, so there it is a clean, close edge.
    float at = (t - u_rim - 1.) / mix(4.6, 1.5, u_dark);
    float step_ = u_rim > 0. ? exp(-at * at * 3.) : 0.;
    vec2 lean = n * (slope - .3 * step_);
    float pool = u_rim > 0. ? .5 * exp(-pow((t - u_rim - 5.) / 3.6, 2.))  : .3 * exp(-pow((t - 4.) / 3., 2.));
    float thin = exp(-max(t, 0.) / 2.2) * .75 + (u_rim > 0. ? .16 * smoothstep(u_rim + mix(9., 1.6, u_dark), u_rim - mix(6., -.2, u_dark), t) : 0.);
    thin *= mix(1., .06 + .42 * behind, u_dark);
    // Coloured glaze runs off a lip and leaves it white.
    float most = max(base.r, max(base.g, base.b));
    vec3 bare = mix(vec3(most) * vec3(.98, 1.02, 1.01), base, .25);
    vec3 wall = mix(base, bare, smoothstep(3.4, .6, t));
    // A chosen plate has a line of deep glaze round it, and its edge bleeds.
    float wander = valueNoise(v_local * .012 + u_id) - .5;
    float brush = abs(t - 2.9 - wander * .35) - (.5 + .35 * valueNoise(v_local * .016 + u_id * 3.));
    float ink = smoothstep(.75, -.35, brush) * u_line * mix(1., .5, u_dark) * (.76 + .3 * valueNoise(v_local * .03));
    wall = mix(wall, mix(DEEP, u_cobalt, u_dark), clamp(ink, 0., 1.));
    // The window is not seen in the step by night: it left a streak there.
    gloss *= 1. - u_dark * smoothstep(3.4, 5., t);
    vec3 face = porcelain(wall, lean, pool, thin, u_dark);
    // The rim stands a little over the middle, and shades the side by the window.
    if (u_rim > 0.) face *= 1. + u_dark * exp(-at * at) * dot(n, FALL) * mix(.10, .28, step(dot(n, FALL), 0.));
    // Light passing through leaves the rim round the grains a little deeper.
    float strong = max(u_tint.r, max(u_tint.g, u_tint.b));
    float hued = smoothstep(.12, .3, 1. - min(u_tint.r, min(u_tint.g, u_tint.b)) / strong);
    vec3 deeper = mix(vec3(.79, .83, .89), mix(vec3(1.), u_tint / strong, .55) * .84, hued);
    if (u_rim > 0.) face *= mix(vec3(1.), deeper, (1. - u_dark) * behind * smoothstep(u_rim + 5., u_rim - 2., t));

    if (u_pierced > 0. && t > 1. && t < u_rim + 4.) {
      // Sprigs of three stand round the rim: one in the middle of each side,
      // one on each corner, and the rest evenly between.
      float mid = u_rim * .5 + 1.;
      vec2 half_ = u_half - mid;
      float r = max(u_radii.x - mid, 1.);
      vec2 p = abs(v_local);
      vec2 q = p - (half_ - r);
      bool isTop = q.y - q.x > 0.;
      float side = (isTop ? half_.x : half_.y) - r;
      vec2 e = max(q, 0.);
      float turn = isTop ? atan(e.x, max(e.y, 1e-3)) : atan(e.y, max(e.x, 1e-3));
      float whole = side + r * .7854;
      // A narrow rim has small ones.
      float small = min(1., u_rim / 15.);
      float s = min(isTop ? p.x : p.y, side) + turn * r;
      float pitch = whole / max(1., floor(whole / (46. * small) + .5));
      float beside = s - floor(s / pitch + .5) * pitch;
      vec2 g = vec2(beside, t - mid);
      vec2 size = vec2(2.5, 5.4) * small;
      float lit = beam(v_scene);
      // The outer two lean away from the middle one, their feet together.
      if (abs(beside) > 3. * small - g.y * .28) {
        const float LEAN = .52;
        g = vec2(abs(beside) - 6.9 * small, t - mid - .9 * small);
        g = vec2(g.x * cos(LEAN) + g.y * sin(LEAN), -g.x * sin(LEAN) + g.y * cos(LEAN));
        size = vec2(2.2, 4.5) * small;
      }
      float gd = grain(g, size);
      vec2 tangent = vec2(-n.y, n.x);
      vec2 facing = tangent * g.x * sign(v_local.x * v_local.y) - n * g.y;
      face = pierce(face, facing, gd, size, u_pierced * mix(mix(lit, lit * lit, u_dark), .9, max(u_line, u_lit)), u_tint, u_dark);
    }
    paint = lay(paint, face, smoothstep(px, -px, d) * u_color.a);
  }
  color = paint * u_opacity;
  color.rgb += dither(v_scene) * color.a;
}`;

/** Tiles: thin, round-shouldered, white or washed with cobalt. */
export const TILE = /* glsl */ `
${SHAPE_UNIFORMS}
${PORCELAIN}
uniform float u_height;  // what is left of its travel, in pixels
uniform float u_wash;    // 1 for a tile painted all over
uniform float u_lit;     // how far light has come up behind it
uniform float u_pale, u_power;
uniform vec3 u_tint;     // what colours that light, white for none
out vec4 color;
// Tiles joined in a row are one piece: a square side has a neighbour.
bool hasLeft() { return u_radii.x + u_radii.w < .5; }
bool hasRight() { return u_radii.y + u_radii.z < .5; }
float box(vec2 shift) {
  vec2 p = v_local - shift;
  if (hasLeft()) p.x = max(p.x, 0.);
  if (hasRight()) p.x = min(p.x, 0.);
  return roundedBox(p, u_half, u_radii);
}
void main() {
  float px = .5 / u_dpr;
  float d = box(vec2(0.)), t = -d;
  float up = max(u_height, 0.);
  vec2 foot = vec2(0., up);
  float solid = 1. - u_disabled;
  vec4 paint = vec4(0.);
  if (d > -2.) {
    float contact = softShadow(box(foot + FALL * (.3 + .35 * up)), 1.3) * (.14 + .065 * up);
    float near = softShadow(box(foot + FALL * (.4 + 1.1 * up)), 1.4 + 1.9 * up) * .2;
    float shade = (1. - (1. - contact) * (1. - near)) * mix(.35, 1., solid);
    shade = mix(shade, min(shade * 1.8, .85), u_dark);
    paint = vec4(mix(vec3(.19, .2, .22), vec3(.012, .013, .018), u_dark), 1.) * shade;
    paint = shine(paint, spill(d, u_dark) * u_lit * u_power * solid);
  }
  vec3 base = toLinear(u_color.rgb);
  vec2 q = vec2((hasLeft() && v_local.x < 0.) || (hasRight() && v_local.x > 0.) ? 0. : v_local.x, v_local.y);
  vec2 n = roundedBoxNormal(q, u_half, u_radii);
  float shoulder = min(5.5, u_half.y * .42);
  float u = clamp(1. - t / shoulder, 0., .985);
  float slope = .62 * u * u / sqrt(1. - u * u) * mix(.35, 1., solid);
  // Set down, it leans on its foot and the shoulder takes less light.
  vec2 lean = n * slope * (1. - .3 * u_press);
  float pool = .55 * exp(-pow((t - shoulder * .9) / 2.6, 2.)) * (1. - u_wash);
  float thin = exp(-max(t, 0.) / 1.6) * mix(.6, .26, u_dark) * solid + u_dark * .05 * u_hover * solid;

  vec3 bare = mix(vec3(.88, .92, .915), vec3(.17, .165, .16), u_dark);
  float wander = valueNoise(v_local * .07 + u_id) * .5;
  float painted = smoothstep(.4, 2.2, t - .2 - wander);
  // A brushful settles towards the edge of the wash as it dries.
  float settled = .2 * exp(-pow((t - 3.4) / 1.7, 2.)) + .12 * (valueNoise(v_scene * vec2(.045, .09) + u_id) - .5);
  vec3 wall = mix(base, mix(bare, base * (1. - settled), painted), u_wash * solid);
  wall *= 1. - (.06 * u_press - .02 * u_hover) * (1. - u_dark);
  vec3 face = porcelain(wall, lean, pool, thin, u_dark);
  // Lit, its lip stays as it is and the light comes up inside it.
  // A thin piece has only a thin lip.
  float lip = min(2., u_half.y * u_half.y * .018);
  float inner = t - lip, lit = u_lit * mix(.4, 1., solid);
  // Loading, a lamp is carried past behind it. Pale words at night need the wall to stay dark.
  float lamplit = simmer();
  lit = max(lit, lamplit * mix(1., .13, u_dark * u_pale));
  vec3 glow = glowing(base, u_tint, u_pale, u_power, inner, min(16., u_half.y - lip), n, v_scene, mix(beam(v_scene), lamplit, u_busy.x), u_dark);
  // By day the light is warm against white glaze, and the wall round it a shade deeper.
  float pale = u_busy.x * u_pale * (1. - u_dark);
  glow = mix(glow, vec3(1., .93, .74), pale * lamplit * .8);
  face *= 1. - .10 * pale;
  glow *= 1. + u_busy.x * (mix(.2, .16, max(u_dark, u_pale)) * lamplit - mix(.16, .2, u_dark) * (1. - u_pale));
  glow *= 1. + .05 * u_hover - .08 * u_press * (1. - u_pale);
  face = mix(face, glow, smoothstep(-.4, 1.4, inner) * lit);
  paint = lay(paint, face, smoothstep(px, -px, d) * u_color.a);
  float seam = min(hasLeft() ? v_local.x + u_half.x : 9., hasRight() ? u_half.x - v_local.x : 9.);
  paint.rgb *= 1. - .16 * exp(-seam * seam * 1.2) * paint.a;
  paint *= step(0., seam);
  color = paint * u_opacity;
  color.rgb += dither(v_scene) * color.a;
}`;

/** Hollows: the wall is thinner there and the glaze lies deeper. */
export const HOLLOW = /* glsl */ `
${SHAPE_UNIFORMS}
${PORCELAIN}
uniform float u_glow; // how far the light has come up, once chosen
uniform float u_filled; // 1 where glaze is poured along it
uniform vec2 u_span;    // from where to where, measured from its middle
uniform float u_isTall;
uniform vec3 u_ink;     // the glaze painted there, seen by day
uniform vec3 u_tint;    // what colours the light after dark, white for none
uniform float u_power;
uniform float u_pale;   // 1 for clear glaze, to write on
out vec4 color;
void main() {
  float px = .5 / u_dpr;
  float d = roundedBox(v_local, u_half, u_radii), t = -d;
  along = v_local.x / 520.;
  gloss = mix(.3, .06, u_dark);
  vec3 base = toLinear(u_color.rgb);
  if (t > 16. && u_glow <= 0.) {
    color = vec4(toSrgb(porcelain(base, vec2(0.), 0., 0., u_dark)) + dither(v_scene), 1.) * u_color.a * u_opacity;
    return;
  }
  vec2 n = roundedBoxNormal(v_local, u_half, u_radii);
  float reach = min(6., min(u_half.x, u_half.y));
  float s = clamp(t / reach, 0., 1.);
  // Down from the edge and level again: leaning inwards on the way.
  float dip = 2.6 * s * (1. - s) * (1. - s);
  // After dark only the shade tells it from the plate: a lit slope would look raised.
  vec2 lean = -n * dip * mix(.95, .4, u_dark);
  float pool = .5 * exp(-pow((t - reach * .7) / 3.6, 2.));
  vec3 face = porcelain(base, lean, pool, .07 * (1. - s) * (1. - u_dark), u_dark);
  // The near wall keeps the window off the floor behind it.
  float under = softShadow(-roundedBox(v_local - FALL * 1.7, u_half, u_radii), 3.4);
  face *= 1. - under * mix(.2, .5, u_dark);
  float behind = beam(v_scene);
  // Light from behind fills the shade, bar a little under the near edge.
  vec3 glow = glowing(u_ink, u_tint, u_pale, u_power, t, min(12., min(u_half.x, u_half.y)), n, v_scene, behind, u_dark) * (1. - under * .16);
  face = mix(face, glow, u_glow * mix(1., .4, u_disabled));

  if (u_filled > .5) {
    const float GAP = 2.;
    vec2 p = u_isTall > .5 ? vec2(-v_local.y, v_local.x) : v_local;
    vec2 size = u_isTall > .5 ? u_half.yx : u_half;
    float reach_ = size.y - GAP;
    vec2 span = clamp(u_span, -size.x + GAP, size.x - GAP);
    // Too short to have round ends, it is a bead that has only begun to form.
    float len = span.y - span.x;
    vec2 half_ = vec2(max(len * .5, reach_), reach_);
    vec2 q = p - vec2(clamp((span.x + span.y) * .5, half_.x - size.x + GAP, size.x - GAP - half_.x), 0.);
    float fd = roundedBox(q, half_, vec4(reach_));
    vec2 fn = roundedBoxNormal(q, half_, vec4(reach_));
    if (u_isTall > .5) fn = vec2(fn.y, -fn.x);
    vec3 glaze = glowing(u_ink, u_tint, 0., u_power, -fd, reach_, fn, v_scene, behind, u_dark);
    face = mix(face, glaze, smoothstep(px, -px, fd) * smoothstep(0., reach_, len) * mix(1., .4, u_disabled));
  }
  // A hair of light where the glaze rolls over the edge.
  float inside = smoothstep(px, -px, d);
  vec4 paint = lay(shine(vec4(0.), spill(d, u_dark) * u_glow), face, inside * u_color.a);
  float roll = exp(-pow(d - .4, 2.) * 1.6);
  float side = dot(n, FALL);
  paint = lay(paint, mix(vec3(1.), vec3(.34, .31, .28), u_dark), roll * max(side, 0.) * mix(.5, .28, u_dark));
  paint = lay(paint, mix(vec3(.4, .5, .52), vec3(.01), u_dark), roll * max(-side, 0.) * mix(.28, .5, u_dark));
  color = paint * u_opacity;
  color.rgb += dither(v_scene) * color.a;
}`;

/** Beads: small, round, and the one place the whole window shows. */
export const BEAD = /* glsl */ `
${SHAPE_UNIFORMS}
${PORCELAIN}
out vec4 color;
float disc(vec2 shift) { return length(v_local - shift) - u_half.x; }
void main() {
  float px = .5 / u_dpr;
  float d = disc(vec2(0.));
  float high = 1. - .45 * u_press;
  float contact = softShadow(disc(FALL * 1.2), 1.8) * .34;
  float near = softShadow(disc(FALL * 3. * high) + 1., 5. * high) * .24;
  float shade = 1. - (1. - contact) * (1. - near);
  shade = mix(shade, min(shade * 1.8, .8), u_dark) * mix(1., .4, u_disabled);
  vec4 paint = vec4(mix(vec3(.16, .19, .23), vec3(.012, .013, .018), u_dark), 1.) * shade;
  vec2 q = v_local / u_half.x;
  float r = min(length(q), .985);
  // A flattened dome.
  vec2 lean = q * (.95 + .5 * r * r / sqrt(1. - r * r));
  vec3 base = toLinear(u_color.rgb);
  vec3 face = porcelain(base, lean, .5 * smoothstep(.55, .95, r), .35 * smoothstep(.75, 1., r) + .14 * u_dark, u_dark);
  // The window again, with its glazing bars, bent by the dome.
  vec2 w = lean - vec2(-.3, -.42);
  float bars = max(smoothstep(.05, .015, abs(w.x)), smoothstep(.05, .015, abs(w.y)));
  face -= bars * window(lean, .06) * mix(.2, .02, u_dark);
  // Light that went in comes out on the far side.
  face += smoothstep(.2, 1., dot(q, normalize(FALL))) * mix(vec3(.05, .06, .05), LAMP * .16, u_dark);
  paint = lay(paint, face, smoothstep(px, -px, d));
  color = paint * u_opacity;
  color.rgb += dither(v_scene) * color.a;
}`;

/**
 * The line under a row of tabs: a thin porcelain rail with a key fret, huiwen,
 * cut into it, as round the rim of a bowl. Under the open tab the keys go right
 * through, and light comes up behind them. The rest are only pressed in.
 */
export const FRET = /* glsl */ `
${SHAPE_UNIFORMS}
${PORCELAIN}
uniform vec2 u_origin; // where the pattern starts: its left end and its foot
uniform vec2 u_span;   // from where to where the keys run in this piece
uniform float u_open;  // 1 for the lit piece, 0 for the whole rail
uniform float u_plain; // 1 for a rail with no keys
out vec4 color;
float stroke(vec2 p, vec2 a, vec2 b) {
  vec2 along_ = b - a;
  return length(p - a - along_ * clamp(dot(p - a, along_) / dot(along_, along_), 0., 1.));
}
void main() {
  float px = .5 / u_dpr;
  // The keys are 7 high, with a pixel of rail above and below.
  vec2 p = vec2(v_scene.x - u_origin.x, v_scene.y - u_origin.y + 7.);
  vec2 ends = u_open > .5 ? u_span + vec2(-1.5, 1.5) : v_scene.x - v_local.x + vec2(-u_half.x, u_half.x);
  vec2 half_ = vec2((ends.y - ends.x) * .5, 4.5);
  vec2 at = vec2(v_scene.x - (ends.x + ends.y) * .5, p.y - 3.5);
  float rail = roundedBox(at, half_, vec4(3.));
  vec2 n = roundedBoxNormal(at, half_, vec4(3.));

  float d = 9.;
  if (u_plain < .5) {
    vec2 q = vec2(mod(p.x, 8.) - .5, p.y - .5);
    // The foot runs on from key to key, and stops with the last.
    d = stroke(vec2(v_scene.x, p.y), vec2(u_span.x + .5, 6.5), vec2(u_span.y - .5, 6.5));
    if (v_scene.x > u_span.x - 1. && v_scene.x < u_span.y + .5) {
      d = min(d, stroke(q, vec2(0., 6.), vec2(0.)));
      d = min(d, stroke(q, vec2(0.), vec2(6., 0.)));
      d = min(d, stroke(q, vec2(6., 0.), vec2(6., 4.)));
      d = min(d, stroke(q, vec2(6., 4.), vec2(2., 4.)));
      d = min(d, stroke(q, vec2(2., 4.), vec2(2.)));
      d = min(d, stroke(q, vec2(2.), vec2(4., 2.)));
    }
  }
  float wide = .44 + .1 * valueNoise(v_scene * vec2(.11, .3));
  float key = smoothstep(wide + px, wide - px, d);
  float inside = smoothstep(px, -px, rail);

  if (u_open < .5) {
    vec3 wall = mix(vec3(.93, .945, .945), vec3(.034, .034, .035), u_dark);
    float u = clamp(1. + rail / 2.4, 0., .97);
    vec3 face = porcelain(wall, n * .7 * u * u, 0., 0., u_dark);
    face *= 1. - key * mix(.2, -.55, u_dark);
    float shade = softShadow(roundedBox(at - FALL * .9, half_, vec4(3.)), 1.8) * mix(.22, .45, u_dark);
    color = lay(vec4(mix(vec3(.13, .19, .215), vec3(.012), u_dark), 1.) * shade, face, inside);
  } else {
    float behind = beam(v_scene);
    vec3 glaze = mix(DEEP * mix(.95, 1.15, behind), vec3(.085, .086, .076), u_dark);
    // Light creeps from each key into the wall round it.
    glaze += exp(-max(d - .4, 0.) * 1.5) * mix(vec3(.1), LAMP * .1, u_dark);
    vec3 face = mix(glaze, mix(vec3(1., 1., .97), vec3(.88, .85, .73) * mix(.92, 1.1, behind), u_dark), key);
    // It pools on the rail and under the label.
    float up = max(-p.y - 1., 0.);
    float across = smoothstep(half_.x + 4., half_.x - 14., abs(at.x));
    float pool = exp(-up * up / 90.) * across * step(p.y, -1.) + exp(-max(rail, 0.) / 2.5) * step(-1., p.y);
    color = shine(vec4(0.), mix(vec3(.05), LAMP * .1, u_dark) * pool * (1. - inside));
    color = lay(color, face, inside);
  }
  color *= u_opacity;
}`;

/**
 * One stroke of thin glaze behind a field's message, from the start of the line
 * to its end. It pools where the brush was set down and runs dry where it left.
 */
export const STROKE = /* glsl */ `
${SHAPE_UNIFORMS}
${PORCELAIN}
uniform vec3 u_ink;
uniform float u_isRtl;
out vec4 color;
void main() {
  float from = (u_isRtl > .5 ? -v_local.x : v_local.x) + u_half.x;
  float left = 2. * u_half.x - from;
  // Every stroke differs, and keeps its own shape.
  vec2 at = vec2(from, v_local.y + floor(hash(vec2(u_id * 97.3, 4.)) * 400.));
  float hairs = valueNoise(at * vec2(.018, .75)) * .65 + valueNoise(at * vec2(.05, 1.7)) * .35;
  float sway = (valueNoise(vec2(from * .02, at.y - v_local.y)) - .5) * 2.4;
  float rough = (valueNoise(at * vec2(.09, .4)) - .5) * 1.6;
  float side = u_half.y - 1.8 - abs(v_local.y + sway * .5) + rough;
  float start = from - 1. - hairs * 3.5 - pow(abs(v_local.y) / u_half.y, 3.) * 3.;
  float end = left - hairs * 9.;
  float inside = smoothstep(-.6, .8, side) * smoothstep(-.6, .9, start) * smoothstep(-1., 2., end);
  // The brush gives out over the last stretch, hair by hair.
  float dry = smoothstep(min(90., u_half.x), 0., left);
  float wet = mix(1., smoothstep(.15, .75, hairs + .35 * (1. - dry)), dry * .7);
  float pool = .3 * exp(-max(start, 0.) / 7.) + .16 * exp(-max(side, 0.) / 1.6);
  float depth = (.145 + .045 * (hairs - .5) + pool * .32) * mix(1., 1.35, u_dark);
  color = vec4(toSrgb(u_ink), 1.) * inside * wet * depth * u_opacity;
  color.rgb += dither(v_scene) * color.a;
}`;

/**
 * A small round plate, for loading: the same lip, glaze and pierced grains as a
 * card's, with one light that goes round behind them.
 */
export const DISH = /* glsl */ `
${SHAPE_UNIFORMS}
${PORCELAIN}
uniform float u_turn; // how far round the light is, 0 to 1
out vec4 color;
const float COUNT = 8.;
void main() {
  float px = .5 / u_dpr, r = length(v_local), d = r - u_half.x, t = -d;
  vec2 n = v_local / max(r, 1e-3);
  vec3 base = toLinear(u_color.rgb);
  gloss = mix(.36, .2, u_dark);
  float contact = softShadow(length(v_local - FALL * .8) - u_half.x, 1.) * .3;
  float near = softShadow(length(v_local - FALL * 1.5) - u_half.x, 2.2) * .2;
  float shade = min((1. - (1. - contact) * (1. - near)) * mix(1., 1.8, u_dark), .8);
  vec4 paint = vec4(mix(vec3(.13, .19, .215), vec3(.012, .013, .018), u_dark), 1.) * shade;
  // A lip, and a well in the middle.
  float u = clamp(1. - t / 2.2, 0., .985), well = u_half.x * .36;
  float at = (r - well) / 1.1;
  vec2 lean = n * (.8 * u * u / sqrt(1. - u * u) - .5 * exp(-at * at * 1.5));
  vec3 face = porcelain(base, lean, .5 * exp(-at * at), exp(-max(t, 0.) / 1.4) * mix(.75, .3, u_dark), u_dark);
  float turn = atan(v_local.x, -v_local.y) / 6.2831853;
  float i = floor(turn * COUNT + .5), a = i / COUNT * 6.2831853;
  vec2 g = vec2(v_local.x * cos(a) + v_local.y * sin(a), v_local.x * sin(a) - v_local.y * cos(a) - u_half.x * .665);
  vec2 size = u_half.x * vec2(.125, .235);
  float behind = fract(u_turn - i / COUNT + 1.);
  float lit = pow(1. - behind, 1.7) * smoothstep(1., .94, behind);
  float leaf = grain(g, size);
  face = pierce(face, g, leaf, size, lit * u_dark, LAMP * 1.15, u_dark);
  // By day light on white says too little, so cobalt pools in the grains instead.
  face = mix(face, WASH, (1. - u_dark) * smoothstep(.5, -size.x * .5, leaf) * (.14 + .82 * lit));
  paint = lay(paint, face, smoothstep(px, -px, d));
  color = paint;
}`;
