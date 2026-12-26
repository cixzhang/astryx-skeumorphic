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
uniform vec2 u_joined;   // 1 where its left and right sides are against a neighbour
out vec4 color;
${LIGHT}
float face(vec2 p) { return roundedBox(p, u_half, u_radii); }
/** The face and the wall under it, as one outline. */
float whole(vec2 p, float wall) { return roundedBox(p - vec2(0., wall * .5), u_half + vec2(0., wall * .5), u_radii); }
/** The same for its shade, which runs on under whatever it is joined to. */
float block(vec2 p, float wall) {
  vec2 more = u_joined * 12.;
  return roundedBox(p - vec2(more.y - more.x, wall * .5), u_half + vec2(more.x + more.y, wall * .5), u_radii);
}

void main() {
  vec2 p = v_local;
  // Cut by hand, so its foot is not quite straight.
  float wander = u_soft * (1. - max(u_joined.x, u_joined.y)) * (valueNoise(vec2(p.x * .011 + u_id * 3.7, u_id)) - .5) * min(u_wall * .30, 1.);
  float wall = max(u_wall + wander, 0.);
  float d = whole(p, wall);
  float cover = smoothstep(.5, -.5, d * u_dpr);

  vec4 under = vec4(0.);
  if (cover < 1.) {
    vec2 foot = p - vec2(0., wall);
    float h = max(u_wall, .8);
    float touch = softShadow(block(p - FALL * h * .35, wall), 1. + h * .35) * .30;
    float thrown = softShadow(block(p - FALL * h * 1.4, wall) + h * .2, 1.5 + h * 1.3) * .17;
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
    float edge = -roundedBox(p + vec2(4. * u_joined.x, 0.), u_half + vec2(4. * u_joined.x, 0.), u_radii);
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
