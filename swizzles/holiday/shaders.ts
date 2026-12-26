import {SHAPE_UNIFORMS} from 'astryx-skeuomorphic/scene';
import {FOIL} from './foil.js';
import {LIGHT, SATIN} from './light.js';

/** Fresh snow by day: long low drifts, fine grain, a few crystals that catch the sun. */
export const GROUND = /* glsl */ `
${LIGHT}
uniform vec3 u_ground;
in vec2 v_scene;
out vec4 color;
void main() {
  vec3 c = toLinear(u_ground);
  if (u_night < .5) {
    // Slope of a few long swells, crossing at odd angles.
    vec2 p = v_scene + 40. * sin(v_scene.yx * vec2(.0031, .0042) + 1.3);
    float slope = .5 * cos(dot(p, vec2(.0062, .0098)) + .4) + .34 * cos(dot(p, vec2(-.0091, .0127)) + 2.1)
      + .22 * cos(dot(p, vec2(.0194, .0113)) + 4.) + .14 * cos(dot(p, vec2(.0071, .0332)) + 1.);
    c *= mix(vec3(1.), vec3(.905, .94, .985), .5 - .42 * slope);
    float grain = valueNoise(v_scene * 1.1) * .6 + hash(floor(v_scene * 2.)) * .4 - .5;
    c *= 1. + grain * .03;
    vec2 cell = floor(v_scene / 34.);
    float chance = hash(cell + 17.);
    if (chance > .9) {
      vec2 at = (cell + .15 + .7 * vec2(hash(cell + 3.), hash(cell + 9.))) * 34.;
      float d = length(v_scene - at);
      c += .5 * exp(-d * d * 2.6) * fract(chance * 37.);
    }
    c *= lightAt(v_scene);
  } else {
    float r = length((v_scene - vec2(u_sceneWidth * .42, -160.)) / vec2(1.5, 1.));
    c *= mix(vec3(.72, .8, .84), vec3(1.9, 1.62, 1.24), exp(-r * r / (620. * 620.)));
  }
  color = vec4(toSrgb(c) + dither(v_scene), 1.);
}`;

/** A lamp far out of focus: a flat disc, a touch brighter at its edge. */
export const BOKEH = /* glsl */ `
uniform vec3 u_tint;
uniform float u_radius, u_glow;
in vec2 v_scene;
in vec2 v_local;
out vec4 color;
void main() {
  float d = length(v_local) / u_radius;
  float disc = smoothstep(1.04, .9, d) * (.72 + .28 * smoothstep(.45, .97, d));
  float halo = exp(-d * d * .55) * .28;
  color = vec4(u_tint * (disc + halo) * u_glow, 0.);
}`;

/** Lays a finished picture over what is there. */
export const COPY = /* glsl */ `
uniform sampler2D u_picture;
uniform vec4 u_view;
in vec2 v_scene;
out vec4 color;
void main() {
  vec2 uv = (v_scene - u_view.xy) / u_view.zw;
  color = texture(u_picture, vec2(uv.x, 1. - uv.y));
}`;

const PART = /* glsl */ `
${SHAPE_UNIFORMS}
${LIGHT}
out vec4 color;
float px() { return .5 / u_dpr; }
/** The same shade on whatever this lies on: never lighter than the thing itself. */
vec3 shadeOn(vec3 under) { return min(shadeInk(), toLinear(under) * .4); }
/** How dark the paper itself is: dark paper needs brighter edges to read. */
float depth() { return smoothstep(.3, .06, luma(toLinear(u_color.rgb))); }
`;

/** A parcel: heavy paper pulled tight over a box, folded crisply at each edge. */
export const PARCEL = /* glsl */ `
${PART}
uniform float u_deep;    // how thick the box is
uniform float u_inSnow;  // 1 when it lies in the snow
float box(vec2 shift) { return roundedBox(v_local - shift, u_half, u_radii); }
void main() {
  float deep = u_deep;
  vec2 lean = vec2(0., 1.);
  float d = box(vec2(0.));
  float inside = smoothstep(px(), -px(), d);
  vec3 paper = toLinear(u_color.rgb) * lightAt(v_scene);
  // Heavy stock: a tooth one can feel more than see.
  float tooth = valueNoise(v_scene * vec2(.9, 1.3)) + .6 * valueNoise(v_scene * 2.3) - .8;
  paper *= 1. + tooth * .014;
  float dark = depth();
  vec4 paint = vec4(0.);

  if (d > -1.) {
    // The side one can see, below the front edge.
    float wall = min(min(box(lean * deep), box(lean * deep * .75)), min(box(lean * deep * .5), box(lean * deep * .25)));
    vec2 foot = lean * deep;
    float touching = softShadow(box(foot + FALL * 1.5), 2.4) * .5;
    float near = softShadow(box(foot + FALL * deep * .8), deep * 1.1) * .34;
    float far = softShadow(box(foot + FALL * deep * 2.), deep * 3.2) * .16;
    float shade = 1. - (1. - touching) * (1. - near) * (1. - far);
    shade *= mix(.92, 1.25, u_night);
    paint = vec4(toSrgb(shadeInk()), 1.) * min(shade, .9);

    float down = clamp((v_local.y - u_half.y) / deep, 0., 1.);
    vec3 side = paper * mix(mix(vec3(.6, .62, .66), vec3(.5), dark), vec3(.42, .4, .38), u_night);
    side *= mix(1.12, .82, down);
    // The paper turns over the edge: light still finds the first of it.
    side += paper * .25 * exp(-pow(down * deep / 1.1, 2.));
    float seen = smoothstep(px(), -px(), wall);
    // Snow has drifted up against its foot.
    if (u_inSnow > .5) {
      float bank = 1.1 + 2.3 * valueNoise(vec2(v_scene.x * .035, u_id)) + .9 * valueNoise(vec2(v_scene.x * .16, u_id + 4.));
      float over = v_local.y - (u_half.y + deep - bank);
      vec3 snow = toLinear(u_parentColor.rgb) * mix(vec3(.62, .7, .82), vec3(.8, .86, .95), smoothstep(0., 3., over));
      side = mix(side, snow, smoothstep(-.7, .7, over));
    }
    paint = lay(paint, side, seen);
  }

  vec3 face = paper;
  if (d > -26.) {
    vec2 n = roundedBoxNormal(v_local, u_half, u_radii);
    float toLamp = dot(n, -normalize(FALL));
    // Pulled tight, it dips a hair before the fold.
    face *= 1. + toLamp * .02 * exp(-pow((d + 8.) / 7., 2.));
    float fold = smoothstep(-2.2, 0., d);
    face *= 1. + fold * toLamp * mix(.09, .5, max(dark, u_night));
    face += fold * max(toLamp, 0.) * mix(.03, .03, dark) * lightAt(v_scene);
    // One hard glint where the crease is sharpest.
    float crease = exp(-pow((d + 1.) / .6, 2.));
    face += crease * (.35 + .65 * max(toLamp, 0.)) * mix(.05, .022, dark) * lightAt(v_scene);
    face *= 1. - .1 * smoothstep(-1., .4, d);
  }
  paint = lay(paint, face, inside * u_color.a);
  color = paint * u_opacity;
  color.rgb += dither(v_scene) * color.a;
}`;

/** A small wrapped box one can push down. */
export const KEY = /* glsl */ `
${PART}
uniform float u_height; // what is left of its travel, in pixels
uniform float u_full;
// Boxes joined in a row share a side: there it has no edge and no shadow.
bool hasLeft() { return u_radii.x + u_radii.w < .5; }
bool hasRight() { return u_radii.y + u_radii.z < .5; }
float box(vec2 shift) {
  vec2 p = v_local - shift;
  if (hasLeft()) p.x = max(p.x, 0.);
  if (hasRight()) p.x = min(p.x, 0.);
  return roundedBox(p, u_half, u_radii);
}
void main() {
  float up = max(u_height, 0.);
  float raised = up / max(u_full, .01);
  float down = 1. - clamp(raised, 0., 1.);
  float d = box(vec2(0.));
  vec2 foot = vec2(0., up);
  vec3 paper = toLinear(u_color.rgb) * lightAt(v_scene);
  float dark = depth();
  float tooth = valueNoise(v_scene * vec2(.9, 1.3)) + .6 * valueNoise(v_scene * 2.3) - .8;
  paper *= 1. + tooth * .014;

  float line = exp(-pow(max(box(foot), 0.) / .8, 2.)) * .3;
  float touching = softShadow(box(foot + FALL * (.6 + .2 * up)), 1.8) * .42;
  float near = softShadow(box(foot + FALL * (1. + .9 * up)), 1.5 + 1.5 * up) * .3 * raised;
  float shade = 1. - (1. - line) * (1. - touching) * (1. - near);
  shade *= mix(1., 1.3, u_night) * (1. - .7 * u_disabled);
  vec4 paint = vec4(toSrgb(shadeOn(u_parentColor.rgb) * .8), 1.) * min(shade, .92);

  float wall = min(min(box(foot), box(foot * .66)), box(foot * .33));
  float low = clamp((v_local.y - u_half.y) / max(up, .5), 0., 1.);
  vec3 side = paper * mix(vec3(.56, .55, .56), vec3(.42), max(dark * .8, u_night));
  side *= mix(1.14, .8, low);
  paint = lay(paint, side, smoothstep(px(), -px(), wall));

  vec2 q = vec2((hasLeft() && v_local.x < 0.) || (hasRight() && v_local.x > 0.) ? 0. : v_local.x, v_local.y);
  vec2 n = roundedBoxNormal(q, u_half, u_radii);
  float toLamp = dot(n, -normalize(FALL));
  vec3 face = paper * (1. + .035 * u_hover * (1. - down));
  // A firm top: nearly flat, tipped a little by the light over it.
  face *= 1. + .05 * (-v_local.y / u_half.y) * (1. - .7 * down);
  float fold = smoothstep(-2.4, 0., d);
  face *= 1. + fold * toLamp * mix(.1, .55, max(dark, u_night * .8)) * mix(1., .4, down);
  face += exp(-pow((d + 1.) / .6, 2.)) * max(toLamp, 0.) * mix(.09, .05, dark) * mix(1., .25, down) * lightAt(v_scene);
  // Pushed in, the rim round it keeps the light off.
  float sunk = softShadow(-box(FALL * 2.4), 4.);
  face *= 1. - down * (1. - u_disabled) * (.05 + .3 * sunk);
  paint = lay(paint, face, smoothstep(px(), -px(), d) * u_color.a);
  float seam = min(hasLeft() ? v_local.x + u_half.x : 9., hasRight() ? u_half.x - v_local.x : 9.);
  paint.rgb *= 1. - .3 * exp(-seam * seam * 1.6) * paint.a;
  paint *= step(0., seam);
  color = paint * u_opacity;
  color.rgb += dither(v_scene) * color.a;
}`;

/** A dent pressed into the paper, or, straight on the ground, a hollow in the snow. */
export const DENT = /* glsl */ `
${PART}
uniform float u_deep, u_inSnow;
float box(vec2 shift) { return roundedBox(v_local - shift, u_half, u_radii); }
void main() {
  float d = box(vec2(0.));
  float soft = mix(px(), 1.6, u_inSnow);
  float inside = smoothstep(soft, -soft, d);
  vec3 floor_ = toLinear(u_color.rgb) * lightAt(v_scene);
  if (u_inSnow > .1) floor_ *= 1. + (valueNoise(v_scene * 1.1) * .6 + hash(floor(v_scene * 2.)) * .4 - .5) * .03;
  else floor_ *= 1. + (valueNoise(v_scene * vec2(.9, 1.3)) + .6 * valueNoise(v_scene * 2.3) - .8) * .012;
  vec2 n = roundedBoxNormal(v_local, u_half, u_radii);
  float toLamp = dot(n, -normalize(FALL));
  float dark = max(depth(), u_night);

  // Narrow grooves are round-bottomed: the far wall turns up to the light.
  float isGroove = smoothstep(11., 7., u_half.y) * 1.;
  floor_ *= 1. + isGroove * .2 * v_local.y / u_half.y;

  float tight = softShadow(-box(FALL * u_deep * .5), u_deep * .8) * .42;
  float loose = softShadow(-box(FALL * u_deep * 1.1), u_deep * 2.4) * .24;
  float shade = 1. - (1. - tight) * (1. - loose);
  shade *= mix(.8, 1.25, dark);
  vec4 paint = lay(vec4(0.), mix(floor_, floor_ * shadeInk() * 3., min(shade, .95)), inside * u_color.a);

  // The paper's rounded lip: shaded where it turns in at the top, lit across from that.
  float lip = exp(-pow((d - .5) / mix(.8, 2., u_inSnow), 2.));
  paint = lay(paint, shadeOn(u_parentColor.rgb), lip * max(toLamp, 0.) * mix(.2, .5, dark) * (1. - .6 * u_inSnow));
  paint = lay(paint, mix(vec3(1.), vec3(.5, .46, .38), dark), lip * max(-toLamp, 0.) * mix(.85, .26, dark));
  color = paint * u_opacity;
  color.rgb += dither(v_scene) * color.a;
}`;

/** Ribbon laid along a groove. */
export const LAID = /* glsl */ `
${PART}
${SATIN}
uniform vec4 u_groove;   // middle and half size of the groove it lies in
uniform float u_grooveRadius, u_cut;
void main() {
  vec2 inGroove = v_scene - u_groove.xy;
  float g = roundedBox(inGroove, u_groove.zw, vec4(u_grooveRadius));
  float across = v_local.y / u_half.y;
  // It ends in a slanted cut.
  float end = v_local.x - u_half.x + (across * .5 + .5) * 3. * u_cut;
  float d = max(g, end);
  float inside = smoothstep(px(), -px(), d);
  float from = v_scene.x - (u_groove.x - u_groove.z);
  vec3 c = satin(toLinear(u_color.rgb), from, across, u_half.y, .02 + across * .3, u_groove.y * .013);
  c *= lightAt(v_scene);
  // The groove's near wall shades it, and it throws a thin shade of its own.
  c *= 1. - .3 * softShadow(-roundedBox(inGroove - FALL * 1.4, u_groove.zw + 1., vec4(u_grooveRadius + 1.)), 2.4);
  float thrown = smoothstep(2.5, 0., end) * smoothstep(px(), -px(), g) * u_cut * .35;
  vec4 paint = vec4(toSrgb(shadeOn(u_parentColor.rgb)), 1.) * thrown;
  color = lay(paint, c, inside) * u_opacity;
}`;

/** A band of ribbon right round a parcel, over the near edge and down its side. */
export const BAND = /* glsl */ `
${PART}
${SATIN}
uniform vec3 u_dye;
uniform float u_width, u_deep, u_drawn, u_bow, u_seed;
void main() {
  float halfWidth = u_width * .5;
  float y = v_local.y + u_half.y;       // down from the parcel's top edge
  float height = 2. * u_half.y;
  float x = v_local.x;
  // Drawn tight: under the bow it is gathered.
  float gather = 1. - .3 * exp(-pow((y - u_bow) / 9., 2.)) * step(0., u_bow);
  float w = halfWidth * gather;
  float across = x / w;
  float end = u_drawn * (height + u_deep + 2.);
  float edge = max(abs(x) - w, max(-y - .8, y - min(end, height + u_deep)));
  float inside = smoothstep(px(), -px(), edge);

  // It lies on the paper, a thread thick.
  float beside = max(abs(v_local.x - FALL.x * 1.6) - w, max(-y, y - min(end, height)));
  float shade = softShadow(beside, 2.6) * mix(.34, .55, u_night) * smoothstep(-.5, 1., y) * step(y, height);
  vec4 paint = vec4(toSrgb(shadeInk()), 1.) * shade;

  float over = smoothstep(height - 1.5, height + 1., y);
  // The bend at each edge of the box turns it through the light.
  float bend = .5 * exp(-y / 3.) - .75 * smoothstep(height - 7., height + 2., y);
  vec3 c = satin(u_dye, y, across, w, bend, u_seed) * lightAt(v_scene);
  c *= mix(1., .5, over);
  c *= 1. - .22 * smoothstep(height + 1., height + u_deep, y);
  paint = lay(paint, c, inside);
  color = paint * u_opacity;
}`;

/** The bow, from its picture, dyed to match. */
export const BOW_FRAGMENT = /* glsl */ `
${PART}
uniform sampler2D u_bow;
uniform vec4 u_box;  // left, top, width, height of the picture in the scene
uniform vec3 u_dye;
// Which size of the picture to read is always said, never left to the graphics
// chip. At the picture's edge a chip guesses wrong and draws a thin box round it.
vec4 at(vec2 shift, float lod) {
  vec2 uv = (v_scene - shift - u_box.xy) / u_box.zw;
  if (uv != clamp(uv, 0., 1.)) return vec4(0.);
  return textureLod(u_bow, uv, lod);
}
void main() {
  float k = u_box.z / 100.;
  float shade = 1. - (1. - at(vec2(1., 2.2) * k, 4.).a * .4) * (1. - at(vec2(3., 6.5) * k, 5.4).a * .36);
  shade *= mix(.85, 1.25, u_night);
  vec4 paint = vec4(toSrgb(shadeInk() * .45 + u_dye * .06), 1.) * min(shade * .85, .9);
  vec4 bow = at(vec2(0.), max(0., log2(float(textureSize(u_bow, 0).x) / (u_box.z * u_dpr))));
  if (bow.a > .003) {
    vec3 b = bow.rgb / bow.a;
    float body = b.r * 1.4;
    vec3 c = u_dye * body * mix(1., .82, b.b);
    c += (u_dye * 1.15 + .1) * b.g * .95;
    // Light goes through satin a little, and comes out redder.
    c += u_dye * u_dye * .25 * body;
    paint = lay(paint, c * lightAt(v_scene), bow.a);
  }
  color = paint * u_opacity;
}`;

/** Mercury glass, blown thin and gilded: it holds a small picture of the room. */
export const BAUBLE = /* glsl */ `
${PART}
${FOIL}
uniform float u_cap;
uniform float u_gilt;  // 1 for gold leaf, which the light runs over as the page scrolls
vec3 room(vec2 m) {
  float low = smoothstep(-.05, .3, m.y);
  // By day: pale sky, a dim far wall, and snow light from below.
  vec3 day = mix(vec3(.92, .98, 1.08), vec3(.5, .5, .52), smoothstep(-.85, .05, m.y));
  day = mix(day, vec3(.2, .19, .2), exp(-pow((m.y - .2) / .13, 2.)) * .9);
  day = mix(day, vec3(.8, .86, .95), low * smoothstep(.25, .75, m.y));
  vec3 night = mix(vec3(.4, .34, .27), vec3(.085, .08, .08), smoothstep(-.95, .2, m.y));
  night += vec3(.5, .34, .19) * smoothstep(.35, .95, m.y);
  return mix(day, night, u_night);
}
vec3 lamps(vec2 m) {
  // The window, bowed by the curve of the glass.
  vec2 w = m + vec2(.36, .4) ;
  w += w.yx * dot(m, m) * .16;
  vec2 q = abs(w) - vec2(.17, .2);
  float pane = smoothstep(.05, -.03, max(q.x, q.y)) * (1. - .75 * smoothstep(.045, .015, min(abs(w.x), abs(w.y - .02))));
  vec3 c = vec3(1.35, 1.42, 1.5) * pane * mix(1., .05, u_night);
  if (u_night > .5) {
    for (int i = 0; i < 6; i++) {
      float t = float(i) / 5.;
      vec2 at = vec2(-.62 + 1.12 * t, -.5 + .34 * t * t - .22 * sin(t * 3.1));
      float r = length((m - at) / (1. - .25 * length(at)));
      c += vec3(1.9, 1.35, .72) * exp(-r * r / .0032) + vec3(.4, .22, .08) * exp(-r * r / .03);
    }
  }
  return c;
}
void main() {
  float R = u_half.x;
  float d = length(v_local) - R;
  vec2 m = v_local / R;
  float high = 1. - .35 * u_press;
  vec3 tint = toLinear(u_color.rgb);
  // It touches down at one point, so the shade is round and slides away from it.
  float touching = softShadow(length((v_local - vec2(.8, R * .34)) * vec2(1., 1.15)) - R * .82, 2.6) * .55;
  float thrown = softShadow(length(v_local - FALL * R * .5 * high) - R * .86, R * .55) * .34;
  float shade = (1. - (1. - touching) * (1. - thrown)) * mix(1., 1.3, u_night) * (1. - .6 * u_disabled);
  vec3 ink = mix(shadeOn(u_parentColor.rgb), tint * .12, .35);
  vec4 paint = vec4(toSrgb(ink), 1.) * min(shade, .9);
  // Light gathered by the glass falls in the middle of its own shade.
  float gathered = exp(-pow(length(v_local - FALL * R * 1.12) / (R * .26), 2.));
  paint.rgb += toSrgb(tint * .5) * gathered * .22 * (1. - u_disabled) * step(0., d);

  if (u_cap > .5) {
    // The crimped metal cap it hangs by.
    vec2 c = v_local + vec2(0., R + .7);
    float cap = max(abs(c.x) - 2.7 - c.y * .18, abs(c.y) - 1.9);
    float ring = abs(length(c + vec2(0., 2.9)) - 1.5) - .42;
    float turn = clamp(c.x / 2.9, -1., 1.);
    vec3 metal = vec3(.62, .46, .24) * (.35 + 1.1 * exp(-pow((turn + .35) / .34, 2.)) + .25 * smoothstep(.5, 1., turn));
    metal *= .85 + .2 * cos(c.x * 5.);
    paint = lay(paint, metal * lightAt(v_scene) * mix(1., .75, u_night), smoothstep(px(), -px(), min(cap, ring)));
  }

  if (d < 1.) {
    float z = sqrt(max(0., 1. - dot(m, m)));
    float rim = pow(1. - z, 2.6);
    // Lower in the window, it sees the lights above it nearer its own top.
    vec2 middle = v_scene - v_local;
    float at = (middle.y + u_windowTop) / u_windowHeight;
    m.y += (clamp(at, 0., 1.) - .4) * .5 * u_gilt * z;
    vec3 c = tint * room(m) * (1.05 + .5 * z);
    // Deeper towards the edge, where one looks through more of the colour.
    c *= mix(1., .55, smoothstep(.55, .95, length(m)) * (1. - rim));
    c += room(m * 1.2) * rim * mix(.4, .3, u_night) * mix(tint, vec3(1.), .5);
    vec3 bright = lamps(m);
    c += bright * mix(tint * 1.3, vec3(1.), .62);
    // The bands of light on the foil, in step with it and bent round the ball.
    float t = at + middle.x / 760. + .17 * (v_local.y + .35 * v_local.x) / (R * (.45 + .55 * z));
    float band = streak(t, .3, 9.) + .7 * streak(t, .62, 34.) + .4 * streak(t, .93, 16.);
    c += mix(tint * 1.5, vec3(1., .9, .66), .45) * band * smoothstep(0., .55, z) * .8 * u_gilt;
    c *= lightAt(v_scene) * (1. + .08 * u_hover) * (1. - .35 * u_disabled);
    paint = lay(paint, c, smoothstep(px(), -px(), d));
  }
  color = paint * u_opacity;
}`;

/** A dusting of snow: a soft crest on the top edge, and loose grains below it. */
export const SNOWCAP = /* glsl */ `
${PART}
uniform float u_amount, u_deepest, u_seed;
/** How much lies here, from 0 to 1. */
float heap(float x) {
  float edge = u_half.x - abs(x);
  float ends = smoothstep(1., 20., edge);
  float h = .35 + .5 * valueNoise(vec2(x * .06 + u_seed, 2.)) + .3 * valueNoise(vec2(x * .17 + u_seed, 7.));
  // Bare in places, as if something had brushed past.
  h *= smoothstep(.2, .6, valueNoise(vec2(x * .026 + u_seed * 2.3, 5.)) + .1);
  return h * ends * u_amount;
}
void main() {
  float x = v_local.x, y = v_local.y + u_half.y;
  float h = heap(x);
  float up = h * u_deepest;
  float slope = (heap(x + 1.) - heap(x - 1.)) * u_deepest * .5;
  float grain = valueNoise(v_scene * 1.7) * .6 + hash(floor(v_scene * 2.)) * .4 - .5;
  // The crest, crumbly along its foot.
  float foot = .9 * h + .8 * (valueNoise(vec2(x * .8 + u_seed, y * .8)) - .5);
  float crest = smoothstep(-.6, .5, y + up) * smoothstep(.8, -.6, y - foot) * smoothstep(.12, .4, h);
  // Grains that came to rest further down, fewer and fewer.
  float loose = 0., lit = 0.;
  vec2 cell = floor(v_local / 1.5);
  for (int i = 0; i < 9; i++) {
    vec2 at = cell + vec2(i % 3 - 1, i / 3 - 1);
    vec2 key = at + floor(u_seed * 13.);
    vec2 q = (at + .2 + .6 * vec2(hash(key + 5.), hash(key + 11.))) * 1.5;
    float down = q.y + u_half.y;
    float density = heap(q.x) * 1.15 * exp(-max(down, 0.) / 2.3) * step(-.5, down) * smoothstep(7., 5., down);
    if (density < .02 || hash(key) > density) continue;
    float r = mix(.35, .85, hash(key + 23.));
    float dot_ = smoothstep(r + .35, r - .35, length(v_local - q));
    loose = max(loose, dot_);
  }
  float inside = max(crest, loose * .92);
  float shade = smoothstep(4.5, 0., y) * smoothstep(-.5, .6, y) * h * .3;
  vec4 paint = vec4(toSrgb(shadeOn(u_color.rgb)), 1.) * shade;
  float facing = clamp(.75 - .32 * (y + up * .3) - slope * .5, .25, 1.);
  vec3 snow = mix(mix(vec3(.5, .6, .74), vec3(.3, .31, .34), u_night), mix(vec3(.97, .98, 1.), vec3(.86, .82, .75), u_night), facing);
  snow *= 1. + grain * .16;
  paint = lay(paint, min(snow, 1.), inside);
  color = paint * u_opacity;
}`;

/** One crumb of it, falling. */
export const CRUMB = /* glsl */ `
${LIGHT}
uniform float u_radius, u_fade;
in vec2 v_scene;
in vec2 v_local;
out vec4 color;
void main() {
  float d = length(v_local);
  float shade = exp(-pow(length(v_local - vec2(.8, 1.6)) / (u_radius * 1.3), 2.)) * .22;
  vec4 paint = vec4(toSrgb(shadeInk()), 1.) * shade;
  vec3 snow = mix(vec3(.94, .96, .98), vec3(.55, .65, .78), smoothstep(-.6, 1., (v_local.y * .8 + v_local.x * .4) / u_radius));
  paint = lay(paint, snow * mix(1., .66, u_night), smoothstep(u_radius + .4, u_radius - .5, d));
  color = paint * u_fade;
}`;

/** Gold foil stamped into a card: a fine line, and a sprig of fir in one corner. */
export const STAMP = /* glsl */ `
${PART}
${FOIL}
uniform vec3 u_sprig;  // where its stem starts, from the middle; and which way it leans, or 0
float strand(vec2 p, vec2 b) { return length(p - b * clamp(dot(p, b) / dot(b, b), 0., 1.)); }
/**
 * A twig from a: a thin stem, and single needles leaning to its tip with card between them.
 * Where another leaves it, between the two places in fork, its lower side is bare.
 */
float twig(vec2 p, vec2 a, float angle, float size, float needle, vec2 fork) {
  vec2 along = vec2(cos(angle), sin(angle));
  p -= a;
  p = vec2(dot(p, along), along.x * p.y - along.y * p.x);
  p.y -= .004 * p.x * p.x;
  float d = strand(p, vec2(size, 0.)) - .55;
  const float GAP = 5.2;
  const vec2 LEAN = vec2(.66, .75);
  // The two sides take turns.
  bool isLower = p.y > 0.;
  float shift = isLower ? .5 : 0.;
  p.y = abs(p.y);
  float n = clamp(floor((p.x - p.y * LEAN.x / LEAN.y) / GAP - shift + .5), 1., floor(size / GAP - shift));
  float root = (n + shift) * GAP;
  if (isLower && root > fork.x && root < fork.y) return d;
  return min(d, strand(p - vec2(root, 0.), LEAN * needle * mix(1., .62, root / size)) - .5);
}
float sprig(vec2 p) {
  p = (p - u_sprig.xy) * vec2(u_sprig.z, 1.);
  if (p.x < -4. || p.x > 52. || p.y < -10. || p.y > 44.) return 9.;
  float d = twig(p, vec2(0.), .5, 46., 10., vec2(8., 30.));
  d = min(d, twig(p, vec2(9.5, 5.4), 1.3, 27., 8.5, vec2(0.)));
  return d;
}
float shapeAt(vec2 p) {
  float edge = roundedBox(p, u_half, u_radii);
  float lines = abs(edge) - .7;
  if (u_sprig.z == 0.) return lines;
  float s = sprig(p);
  return min(lines, s);
}
void main() {
  float d = shapeAt(v_local);
  if (d > 3.) discard;
  float in_ = smoothstep(px(), -px(), d);
  // The die leaves a small wall: shaded where it faces away, lit across from it.
  float shade = smoothstep(.9, -.4, shapeAt(v_local + vec2(.5, .8))) * .42;
  float lip = smoothstep(.8, -.3, shapeAt(v_local - vec2(.5, .9))) * .2;
  vec4 paint = lay(vec4(0.), toLinear(u_color.rgb) * .25, shade);
  paint = lay(paint, vec3(1., .96, .88), lip * (1. - shade) * mix(1., .5, u_night));
  color = lay(paint, foil(v_scene) * mix(vec3(1.), min(lightAt(v_scene), vec3(1.1)), .5), in_) * u_opacity;
}`;
