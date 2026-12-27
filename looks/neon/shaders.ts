import {SHAPE_UNIFORMS} from 'astryx-skeuomorphic/scene';

/**
 * How everything here is lit. Colours are linear light, and `finish` maps them
 * to the screen the way film does, so a bright lamp goes pale at its core
 * instead of clipping to a flat colour.
 */
const LIGHT = /* glsl */ `
uniform sampler2D u_near, u_toward;
uniform vec4 u_view;
out vec4 color;

vec3 lampLight(vec2 p) {
  vec2 uv = (p - u_view.xy) / u_view.zw;
  return texture(u_near, vec2(uv.x, 1. - uv.y)).rgb * .5;
}
/** Points along the surface toward the lamps. Longer when they are to one side. */
vec2 towardLamps(vec2 p) {
  vec2 uv = (p - u_view.xy) / u_view.zw;
  return texture(u_toward, vec2(uv.x, 1. - uv.y)).xy;
}
/** What little light the room has, on a face that leans by \`slope\`. It comes from up and to the left. */
vec3 roomLight(vec2 slope) {
  return vec3(.052, .056, .064) * max(0., 1. - slope.y * .75 - slope.x * .25);
}
/** A matt surface. */
vec3 lit(vec3 paint, vec2 slope, vec3 lamps, vec2 toward) {
  return paint * (roomLight(slope) + lamps * max(.12, 1. + 1.7 * dot(slope, toward)));
}
float hexagon(vec2 p, float r) {
  const vec3 k = vec3(-.866025404, .5, .577350269);
  p = abs(p);
  p -= 2. * min(dot(k.xy, p), 0.) * k.xy;
  p -= vec2(clamp(p.x, -k.z * r, k.z * r), r);
  return length(p) * sign(p.y);
}
/** Hazard paint, a little worn at the edges of each stripe. */
vec3 hazard(vec2 p) {
  float along = (p.x + p.y) / 11.;
  float wear = (valueNoise(p * .9) - .5) * .1 + (valueNoise(p * .23) - .5) * .06;
  float stripe = smoothstep(.22, .28, abs(fract(along) - .5) + wear * .5);
  return mix(vec3(.62, .30, .012), vec3(.018), stripe) * (.86 + .28 * valueNoise(p * .35));
}
vec4 finish(vec3 light, float alpha) {
  vec3 c = toSrgb(1. - exp(-max(light, 0.)));
  // Dark gradients band in 8 bits without this.
  c += (hash(gl_FragCoord.xy) - .5) / 255.;
  return vec4(c * alpha, alpha);
}
float edge(float d, float dpr) { return smoothstep(.5, -.5, d * dpr); }
`;

const PART = SHAPE_UNIFORMS + LIGHT + /* glsl */ `
uniform vec3 u_lamp;    // colour of the light behind this part
uniform float u_level;  // how brightly it burns
`;

/** Everything that gives off light, drawn small for the light map. */
export const GLOW = SHAPE_UNIFORMS + /* glsl */ `
uniform vec3 u_lamp;
uniform float u_level;
out vec4 color;
void main() {
  float d = roundedBox(v_local, u_half, u_radii);
  float a = smoothstep(2., -2., d) * u_opacity;
  color = vec4(u_lamp * u_level * a, a);
}`;

/** The housing: matt powder coat that shows its tooth only where light grazes it. */
export const HOUSING = LIGHT + /* glsl */ `
uniform vec3 u_ground;
uniform sampler2D u_tooth;
uniform float u_dpr;
in vec2 v_scene;
void main() {
  vec3 paint = -log(1. - toLinear(u_ground)) / roomLight(vec2(0));
  vec2 tooth = (texture(u_tooth, v_scene / 256.).rg - .5) * 2.;
  vec3 lamps = lampLight(v_scene);
  vec2 toward = towardLamps(v_scene);
  // The room lamp falls off gently down the page.
  float pool = mix(1.12, .92, smoothstep(0., 1100., v_scene.y));
  vec3 paintLit = max(paint, vec3(.11));
  vec3 c = paint * roomLight(tooth * .1) * pool + paintLit * lamps * max(.2, 1. + dot(tooth, toward) * .8);
  color = finish(c, 1.);
}`;

/**
 * A display: thick, slightly domed glass over a dark phosphor, held in a
 * machined frame that catches the light of everything round it.
 */
export const PANE = PART + /* glsl */ `
uniform float u_isHazard;
uniform float u_isTray;
const float FRAME = 7.;
/** Honeycomb: x is the distance to a cell wall, yz the cell's centre. */
vec3 honeycomb(vec2 p) {
  p = p.yx;
  const vec2 s = vec2(1., 1.7320508);
  vec2 a = mod(p, s) - s * .5, b = mod(p - s * .5, s) - s * .5;
  vec2 g = dot(a, a) < dot(b, b) ? a : b;
  vec2 q = abs(g);
  return vec3(.5 - max(dot(q, vec2(.5, .8660254)), q.x), (p - g).yx);
}
void main() {
  float d = roundedBox(v_local, u_half, u_radii);
  vec2 n = roundedBoxNormal(v_local, u_half, u_radii);
  vec3 lamps = lampLight(v_scene);
  float inside = edge(d, u_dpr);
  // Only the frame and the rim of the glass care where light comes from.
  bool isRim = d > -16.;
  vec2 toward = isRim ? towardLamps(v_scene) : vec2(0);

  if (u_isTray > .5) {
    // A tray milled into the housing: a lip, a shaded wall, a darker floor.
    float lip = edge(d - 1.2, u_dpr) - inside;
    float wall = smoothstep(-3.5, 0., d);
    float fromTop = softShadow(-roundedBox(v_local - vec2(1.5, 4.), u_half, u_radii), 7.);
    vec3 floorPaint = -log(1. - toLinear(u_color.rgb)) / roomLight(vec2(0));
    vec3 c = lit(max(floorPaint, vec3(.05)), -n * wall * .9, lamps, toward);
    c *= 1. - .5 * fromTop * smoothstep(-14., 0., d);
    c = mix(c, lit(vec3(.3), n * .7, lamps, toward), lip);
    float a = max(inside, lip) * u_opacity;
    color = finish(c, 1.) * a;
    return;
  }

  float frameOuter = edge(d - FRAME, u_dpr), shade = 0.;
  vec3 frame = vec3(0);
  if (d > -2.) {
    // The frame, from its outer edge to the glass: a fillet, a flat, a chamfer.
    float fillet = smoothstep(FRAME - 1.8, FRAME, d);
    float chamfer = smoothstep(2.6, 1.4, d);
    vec2 slope = n * (fillet * .95 - chamfer * .9);
    float brushed = valueNoise(vec2(dot(v_scene, vec2(-n.y, n.x)) * .05, dot(v_scene, n) * 3.));
    // Gunmetal, a little light: the eye opens up in the dark.
    vec3 metal = vec3(.2415, .2352, .2268) * (.9 + .2 * brushed);
    if (u_isHazard > .5) metal = mix(hazard(v_scene), metal, max(fillet, chamfer) * .8);
    frame = lit(metal, slope, lamps, toward);
    // Its polished edges show the lamps themselves.
    frame += lamps * .16 * (fillet + chamfer) * max(0., dot(slope, toward));
    frame *= 1. - .75 * smoothstep(1., .2, d);

    // Shade on the housing round it.
    shade = .75 * softShadow(roundedBox(v_local - vec2(1., 5.), u_half + FRAME, u_radii + FRAME), 13.) * .8;
  }

  // Glass. It domes, so what lies deep in it bends toward the rim.
  vec2 q = v_local / u_half;
  float rim = -d;
  vec3 c = vec3(.0016, .0014, .0013);
  float pool = 1. - .55 * dot(q * q, vec2(.45, .55));
  float raster = 1. + .05 * sin(v_scene.y * 2.0944);
  // Barely driven, the phosphor is a brown-black: near its own colour, not red.
  vec3 ember = u_lamp + vec3(.05, .2, .1) * max(u_lamp.r, u_lamp.b);
  c += ember * u_level * pool * raster;
  // The shade of the frame, which stands above the phosphor.
  float under = smoothstep(0., 13., rim) * (1. - .35 * softShadow(-roundedBox(v_local - vec2(1., 5.), u_half, u_radii), 9.));
  c *= mix(.25, 1., under);

  // The ruled frame every readout carries, with one heavy corner and a scale.
  vec2 box = u_half - 8.;
  float cut = 7.;
  vec2 k = abs(v_local) - box;
  float ruled = max(max(k.x, k.y), (v_local.x * v_local.y > 0. ? (k.x + k.y + cut) * .7071 : -1e3));
  float line = smoothstep(1., 0., abs(ruled) * max(1., u_dpr * .8));
  float isHeavy = step(v_local.x, -box.x + 34.) * step(v_local.y, -box.y + 34.);
  float heavy = smoothstep(.9, .3, abs(ruled - .4)) * isHeavy;
  float tickAt = v_local.x + box.x - 48.;
  float tick = smoothstep(.75, .25, abs(mod(tickAt + 4., 8.) - 4.)) * step(0., tickAt) * step(tickAt, 97.);
  float tall = mod(floor((tickAt + 4.) / 8.), 4.) < .5 ? 5. : 3.;
  tick *= step(-box.y, v_local.y) * step(v_local.y, -box.y + tall);
  tick *= step(90., u_half.x);
  c += u_lamp * (line * .085 + heavy * .6 + tick * .18) * (1. + 1.4 * u_on) + ember * line * .02;

  // Selected: a bank of cells comes up at the far end.
  if (u_on > .004) {
    vec3 cell = honeycomb((v_local - vec2(u_half.x, 0.)) / 17.);
    float reach = clamp(1. + cell.y * 17. / min(190., u_half.x * .8), 0., 1.);
    float burns = hash(cell.yz * 3.7 + 9.) * .75 + .25;
    float face = smoothstep(.05, .10, cell.x);
    float hollow = 1. - .55 * smoothstep(.1, .45, cell.x);
    c += u_lamp * u_on * reach * reach * burns * face * hollow * .2 * smoothstep(-3., -16., ruled);
  }

  // Light from what is lit on it spreads in the thickness of the glass, and
  // its polished edge pipes some of that round the rim.
  c += mix(lamps, vec3(dot(lamps, vec3(.4, .45, .15))), .25) * .02;
  float lens = smoothstep(4.2, 2.6, rim) * smoothstep(.6, 1.6, rim);
  c += lens * (lamps * .22 * (.4 + max(0., dot(n, -toward))) + u_lamp * .02 + roomLight(n * .8) * .010);
  // The room in the glass: a soft ceiling panel, bowed by the dome.
  float bow = v_local.y + u_half.y - 15. - 9. * q.x * q.x;
  float panel = smoothstep(11., 0., abs(bow)) * smoothstep(1.02, .35, abs(q.x + .25));
  c += roomLight(vec2(0)) * (.0042 + .0075 * panel + .005 * smoothstep(1.2, -1.2, q.y + q.x * .35));

  vec3 whole = mix(frame, c, inside);
  whole = mix(whole, vec3(.0006), smoothstep(1.3, .1, abs(d - .2)));
  float a = max(frameOuter, shade) * u_opacity;
  color = finish(whole, 1.) * frameOuter * u_opacity;
  color.a = a;
}`;

/** The hole a switch sits in: a dark gap and a thin turned ring, or hazard paint. */
export const SEAT = PART + /* glsl */ `
uniform float u_isHazard;
void main() {
  float d = roundedBox(v_local, u_half, u_radii);
  vec2 n = roundedBoxNormal(v_local, u_half, u_radii);
  float width = mix(3.4, 6.5, u_isHazard);
  float outer = edge(d - width, u_dpr);
  float gap = edge(d - 1.8, u_dpr);
  vec3 lamps = lampLight(v_scene);
  vec2 toward = towardLamps(v_scene);
  float fall = smoothstep(width - 1.2, width, d) - smoothstep(2.9, 1.9, d);
  vec3 paint = u_isHazard > .5 ? hazard(v_scene) : vec3(.32);
  vec3 c = lit(paint, n * fall * .9, lamps, toward);
  // Light from the lamp escapes round the cap.
  vec3 leak = u_lamp * u_level * .35 * smoothstep(2.4, 0., d);
  c = mix(c, vec3(.001) + leak, gap);
  float a = outer * u_opacity;
  color = finish(c, 1.) * a;
}`;

/** A moulded, frosted cap with lamps behind it. */
export const CAP = PART + /* glsl */ `
uniform float u_isLoose; // a cap that slides in a slot, so it has no seat of its own
uniform float u_lift;    // how far it is picked up out of that slot
void main() {
  vec2 half_ = u_half - vec2(.5);
  vec4 radii = max(u_radii, vec4(5. * u_lift));
  float d = roundedBox(v_local, half_, radii);
  vec2 n = roundedBoxNormal(v_local, half_, radii);
  float inside = edge(d, u_dpr);
  float bevel = smoothstep(-5., 0., d);
  bevel *= bevel;
  vec3 lamps = lampLight(v_scene);
  vec2 toward = towardLamps(v_scene);

  // Lamps sit in a row behind the cap, and the frosting blurs them together.
  float count = max(1., floor(u_half.x * 2. / 64. + .5));
  float pitch = u_half.x * 2. / count;
  float x = mod(v_local.x + u_half.x, pitch) - pitch * .5;
  // Its own lamp and the two beside it, where there are any.
  vec3 away = vec3(x, x - pitch, x + pitch) / pitch;
  vec3 near = exp(-away * away * 4.2);
  float at = (v_local.x + u_half.x) / pitch;
  float row = near.x + near.y * step(at, count - 1.) + near.z * step(1., at);
  float y = v_local.y / (u_half.y * 2.);
  float hot = min(1., row) * exp(-y * y * 8.);
  // Loading, the lamps come up one after another along the row.
  float level = u_level * mix(1., .62 + .95 * simmer(), u_busy.x) + .2 * simmer();
  float frost = 1. + (valueNoise(v_scene * 1.7) - .5) * .05 + (hash(floor(v_scene * u_dpr)) - .5) * .03;
  float glow = mix(.6, 1.45, hot) * mix(1., .5, bevel) * frost;
  // Barely lit, a filter shows brown rather than its full colour.
  vec3 through = u_lamp + vec3(.03, .13, .06) * max(u_lamp.r, .2) * smoothstep(.5, 0., u_level);
  vec3 c = through * level * glow;
  // The moulded edge carries light round to its corner.
  c += u_lamp * level * .28 * smoothstep(-1.4, -.3, d);

  // Unlit, that edge still holds a trace in the dark.
  c += (u_lamp * .03 + vec3(.012)) * smoothstep(1., .2, u_level) * (1. - .8 * u_disabled) * smoothstep(-2., -.6, d);

  // What the plastic itself looks like: smoky, with a faint gloss.
  vec3 body = -log(1. - toLinear(min(u_color.rgb, vec3(.98)))) / 1.9;
  body *= u_disabled > .5 ? 2.1 : 3.;
  float lift = 1. - u_press;
  vec2 slope = n * bevel * (.55 + .35 * lift);
  c += lit(body, slope, lamps * .45, toward);
  c += roomLight(slope) * .010 * smoothstep(1., -1.2, v_local.y / u_half.y) * (1. - bevel);
  // Pressed below its seat, it takes the shade of the rim.
  float sunk = smoothstep(-5., 0., roundedBox(v_local - vec2(0., 2.), half_, u_radii));
  c *= 1. - .3 * u_press * sunk * smoothstep(1., -1., v_local.y / u_half.y);
  if (u_isLoose > .5) {
    // Its moulded side: dark at the foot, with the top edge catching light.
    float side = smoothstep(-2.2 - 1.6 * u_lift, -.6, d);
    c *= 1. - .62 * side;
    c += (roomLight(n) * .05 + u_lamp * u_level * (.16 + .5 * u_lift) * max(0., -n.y)) * side;
  }
  float shade = u_isLoose * softShadow(roundedBox(v_local - vec2(0., 1. + 4. * u_lift), half_, radii), 3. + 9. * u_lift) * .8;
  shade = max(shade, u_isLoose * edge(d - 1.5, u_dpr) * .92);
  color = finish(c, 1.) * inside * u_opacity;
  color.a = max(inside, shade) * u_opacity;
}`;

/** Anything cut into a surface: a readout, a tick box, a hexagonal lamp or a slot. */
export const WELL = PART + /* glsl */ `
uniform float u_isHex, u_isLamp;
void main() {
  float d = roundedBox(v_local, u_half, u_radii);
  vec2 n = roundedBoxNormal(v_local, u_half, u_radii);
  if (u_isHex > .5) {
    const vec2 e = vec2(.5, 0.);
    float r = u_half.y - 1.2;
    d = hexagon(v_local, r);
    n = normalize(vec2(hexagon(v_local + e.xy, r) - hexagon(v_local - e.xy, r), hexagon(v_local + e.yx, r) - hexagon(v_local - e.yx, r)) + 1e-5);
  }
  vec3 lamps = lampLight(v_scene);
  vec2 toward = towardLamps(v_scene);
  float inside = edge(d, u_dpr);
  float lip = edge(d - 1.4, u_dpr);
  vec3 ring = lit(vec3(.338), -n * .8, lamps, toward);

  vec3 c = vec3(.0012, .0010, .0009) + lamps * .012;
  vec2 q = v_local / u_half;
  float under = smoothstep(0., 7., -roundedBox(v_local - vec2(0., 2.), u_half, u_radii));
  if (u_isHex > .5) under = 1.;
  float profile = u_isLamp > .5
    ? mix(1.25, .55, smoothstep(.1, 1.15, length(q)))
    : mix(.4, 1., under) * (1. - .3 * dot(q, q) * .5);
  vec3 through = u_lamp + vec3(.05, .2, .1) * u_lamp.r * smoothstep(.3, 0., u_level);
  c += through * u_level * profile;
  // An unlit lens still shows its moulding.
  // In the dark its rim holds a trace of the lamp's own colour.
  if (u_isLamp > .5) {
    float moulding = smoothstep(-4., -1.2, d);
    c += (1. - u_on) * (roomLight(n * .6) * .02 * moulding + (through * .035 + vec3(.012)) * (moulding + .16));
  }
  float hair = smoothstep(1.1, .3, abs(d + 1.7));
  vec3 cold = vec3(.05, .42, .75);
  if (u_isLamp < .5) c += hair * mix(u_lamp * (.11 + .1 * u_hover), cold * .8, u_focus);
  c += roomLight(vec2(0)) * (.003 + .006 * smoothstep(.2, -1., q.y)) * inside;
  c = mix(ring, c, inside);
  c = mix(c, vec3(.0006), smoothstep(1., .1, abs(d + .3)));
  color = finish(c, 1.) * lip * u_opacity;
}`;

/**
 * A lit plate: a slip of coloured glass with its lamp close behind, printed on
 * in black, and with one corner cut off, as on the warning blocks of a console.
 */
export const PLATE = PART + /* glsl */ `
uniform float u_isRtl;
uniform float u_face; // how bright the glass itself looks, its lamp seen straight on
const float CUT = 9.;
float glass(vec2 p) {
  if (u_isRtl > .5) p.x = -p.x;
  vec2 corner = p - u_half;
  return max(roundedBox(p, u_half, vec4(1.5)), (corner.x + corner.y + CUT) * .7071);
}
void main() {
  float d = glass(v_local);
  // The tube runs along the middle, so the light is softer above, below and at the ends.
  float across = v_local.y / u_half.y;
  float ends = 1. - exp(-max(u_half.x - abs(v_local.x), 0.) / 13.);
  float lamp = mix(.34, 1.16, exp(-across * across * 1.25)) * mix(.5, 1., ends);
  // Opal glass: never quite even, and faintly ruled like the screens.
  lamp *= 1. + (valueNoise(v_scene * vec2(.045, .09)) - .5) * .1;
  lamp *= 1. + .035 * sin(v_scene.y * 2.0944);
  // It thins towards its cut edge, where the light gathers in a hair.
  float rim = exp(-pow((d + 1.) / .8, 2.));
  lamp *= mix(1., .8, smoothstep(-3.5, 0., d)) + rim * .34;
  vec3 c = u_lamp * u_face * lamp;
  // The room, faintly, along the top of the glass.
  c += roomLight(vec2(0.)) * .035 * smoothstep(-.35, -1., across);
  float inside = edge(d, u_dpr);
  vec4 plate = vec4(finish(c, 1.).rgb, 1.) * inside;
  // What gets out lights the panel round it.
  float away = max(d, 0.);
  vec3 spill = u_lamp / max(max(u_lamp.r, u_lamp.g), u_lamp.b) * (.16 * exp(-away * .5) + .09 * exp(-away * .16)) * smoothstep(18., 8., away);
  color = (plate + vec4(spill, 0.) * (1. - inside)) * u_opacity;
}`;

/** A light meter: a row of small lamps behind smoked glass, with a printed scale. */
export const METER = PART + /* glsl */ `
uniform vec4 u_span;   // lit from x to y; still fading from z to w, in local pixels
uniform float u_scale; // 1 to print a scale under it
uniform vec3 u_stuck;  // what the last cells burn when it cannot go on
uniform float u_last;  // how many of them, or 0
void main() {
  bool isTall = u_half.y > u_half.x;
  vec2 p = isTall ? vec2(-v_local.y, v_local.x) : v_local;
  vec2 h = isTall ? u_half.yx : u_half;
  float d = roundedBox(v_local, u_half, vec4(2.5));
  vec2 n = roundedBoxNormal(v_local, u_half, vec4(2.5));
  vec3 lamps = lampLight(v_scene);
  vec2 toward = towardLamps(v_scene);
  float inside = edge(d, u_dpr), lip = edge(d - 1.4, u_dpr);

  float count = max(4., floor((h.x * 2. - 4.) / 7. + .5));
  float pitch = (h.x * 2. - 4.) / count;
  float at = clamp(floor((p.x + h.x - 2.) / pitch), 0., count - 1.);
  float middle = -h.x + 2. + (at + .5) * pitch;
  float covered = clamp((u_span.y - middle) / pitch + .5, 0., 1.) * clamp((middle - u_span.x) / pitch + .5, 0., 1.);
  float fading = clamp((u_span.w - middle) / pitch + .5, 0., 1.) * clamp((middle - u_span.z) / pitch + .5, 0., 1.);
  vec2 s = vec2(p.x - middle, p.y);
  vec2 cellHalf = vec2(pitch * .5 - .9, h.y - 2.6);
  float cell = roundedBox(s, cellHalf, vec4(.6));
  float on = edge(cell, u_dpr);
  float body = mix(.72, 1.25, exp(-dot(s / cellHalf, s / cellHalf) * 1.1));

  vec3 c = vec3(.0012, .0010, .0009) + lamps * .010;
  // Dead lamps are just visible, as they are in a real one.
  c += on * (u_lamp * .010 + lamps * .03 + roomLight(vec2(0)) * .006);
  float burn = max(covered, fading * .28);
  vec3 lamp = u_last > 0. && (u_span.y - middle) / pitch < u_last ? u_stuck : u_lamp;
  c += lamp * u_level * burn * body * on;
  c += lamp * u_level * .06 * burn * (1. - on);
  c *= 1. - .3 * smoothstep(3., 0., p.y + h.y);
  c += roomLight(vec2(0)) * .004;
  vec3 ring = lit(vec3(.13), -n * .8, lamps, toward);
  c = mix(ring, c, inside);
  c = mix(c, vec3(.0006), smoothstep(1., .1, abs(d + .3)));
  float a = lip;

  // Eleven marks, taller at the ends and the middle.
  float step_ = (h.x * 2. - 4.) / 10.;
  float i = floor((p.x + h.x - 2.) / step_ + .5);
  float off = p.x + h.x - 2. - i * step_;
  float len = mod(i, 5.) < .5 ? 5. : 3.;
  float mark = smoothstep(.8, .3, abs(off)) * step(h.y + 4.5, p.y) * step(p.y, h.y + 4.5 + len) * step(-.5, i) * step(i, 10.5) * u_scale;
  vec3 ink = u_lamp * .22;
  c = mix(c, ink, mark);
  a = max(a, mark * .8);
  color = finish(c, 1.) * a * u_opacity;
}`;

/** A machined aluminium grip. Every ridge takes its light from the lamps beside it. */
export const GRIP = PART + /* glsl */ `
void main() {
  float d = roundedBox(v_local, u_half, u_radii);
  vec2 n = roundedBoxNormal(v_local, u_half, u_radii);
  vec3 lamps = lampLight(v_scene);
  vec2 toward = towardLamps(v_scene);
  float inside = edge(d, u_dpr);
  float shade = softShadow(roundedBox(v_local - vec2(1., 4.), u_half, u_radii), 7.) * .8;

  // A dished top with fine ribs either side of a slot.
  float rib = sin(v_local.x * 2.6);
  float inSlot = smoothstep(1.9, 1.3, abs(v_local.x));
  float isRibbed = smoothstep(2.4, 3., abs(v_local.x)) * smoothstep(-1.6, -2.6, d);
  vec2 slope = vec2(rib * .55 * isRibbed, v_local.y / u_half.y * -.35 * (1. - inSlot));
  slope = mix(slope, n * .9, smoothstep(-1.8, -.4, d));
  float grain = valueNoise(vec2(v_scene.x * .4, v_scene.y * 5.));
  vec3 metal = vec3(.36, .355, .345) * (.86 + .28 * grain) * mix(1., .78, isRibbed * (.5 - .5 * rib));
  vec3 c = lit(metal, slope, lamps * .62, toward) * 3.2;
  c += lamps * .35 * pow(max(0., dot(slope, toward)), 2.);
  // The slot holds a light pipe.
  float pipe = inSlot * smoothstep(-2.6, -3.6, d);
  c = mix(c, vec3(.002) + u_lamp * u_level, pipe);
  float a = max(inside, shade) * u_opacity;
  color = finish(c, 1.) * inside * u_opacity;
  color.a = a;
}`;
