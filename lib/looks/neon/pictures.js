/** A line is a glowing tube. An area is a pane of coloured glass, brightest along its edge, and one that says something has a lamp behind it. */
export const PANEL = /* glsl */ `
vec4 picture(vec2 p) {
  float d = away(p);
  float isPane = smoothstep(3., 6., u_thick) * u_isArea;
  vec3 deep = u_ink.rgb * u_ink.rgb;
  // The more white there is in a colour, the less it can be a light of its own.
  float pale = min(u_ink.r, min(u_ink.g, u_ink.b));
  // On something pale it would burn out, so there it is only coloured glass.
  float isUnlit = smoothstep(.45, .7, light(u_under.rgb));
  float on = u_chart * (1. - u_isArea) * felt(p);
  vec3 tube = mix(u_ink.rgb, vec3(1.), mix(mix(.7, 1., on), .12, isUnlit) * smoothstep(0., -min(u_thick, 2.), d));
  float line = .94 + .06 * step(1., mod(v_scene.y, 3.));
  vec3 pane = mix(u_ink.rgb, deep, .3 * (1. - u_isSignal) * smoothstep(-1., -14., d)) * line * mix(mix(.9, .74, pale), 1., u_isSignal);
  pane += (vec3(1.) - pane) * .12 * u_isSignal * smoothstep(0., -min(u_thick, 40.), d);
  pane += (vec3(1.) - pane) * .16 * exp(d * .9);
  vec3 c = mix(tube, pane, isPane);
  float o = max(d, 0.);
  float glow = (1. + .9 * min(on, 1.)) * (.5 * exp(-o * .9) + .24 * exp(-o * .3)) * smoothstep(15., 8., o) * mix(1., mix(.45, 1.3, u_isSignal), isPane) * (1. - isUnlit);
  float a = edge(d);
  return vec4(c * a, a) + vec4(deep * glow * (1. - a), 0.);
}
#define OWN_CHART
/** The fill under a line is reeded glass with the line's light behind it. Each rib bends what it shows, so the light comes through in steps. */
vec4 wash(vec2 p) {
  float at = mod(p.x + u_half.x, 7.) / 7. - .5;
  vec2 seen = p + vec2(at * 16., 0.);
  float on = felt(seen), by = fallen(seen) / (34. + 34. * on);
  float rib = mix(.45, 1., smoothstep(.5, .1, abs(at))) + .25 * exp(-pow((at + .22) / .1, 2.));
  float a = (.16 + (1.5 + 1.1 * on) * exp(-by)) * rib;
  return vec4(u_ink.rgb, 1.) * min(a, 2.6) * edge(away(p));
}
/** A point on a line is a round pilot lamp: a dark ring, and a lens lit from behind. The one being read is white hot. */
vec4 lamp(vec2 p) {
  float size = min(u_half.x, u_half.y), on = felt(p), d = length(p) - size + 1., o = max(d, 0.), lens = d + 2.2;
  vec2 q = p / (size - 3.2);
  vec3 c = u_ink.rgb * (.55 + .45 * exp(-dot(q, q) * .8));
  c += (1. - c) * ((.25 + .6 * on) * exp(-dot(q, q) * mix(4., 1.6, on)) + .35 * exp(-dot(q + vec2(.35, .45), q + vec2(.35, .45)) * 14.));
  c = mix(vec3(.03, .035, .04) + u_ink.rgb * .1, c, edge(lens));
  vec3 glow = u_ink.rgb * (.34 * exp(-o * .5) + .16 * exp(-o * .2)) * smoothstep(13., 6., o) * mix(.7, 1.7, on);
  float a = edge(d);
  return vec4(c * a, a) + vec4(glow * (1. - a), 0.);
}
/**
 * A bar is a stack of lamps, as a gauge on the command deck has. Its end is
 * always whole, as that is what is read. Under a pointer every lamp is up, the
 * end is white hot, and a press runs along it.
 */
vec4 mark(vec2 p) {
  if (u_chart < .5 || u_isArea < .5 || u_isBox < .5) return picture(p);
  if (isPoint()) return lamp(p);
  bool isAcross = u_chart > 1.5;
  float d = away(p), len = isAcross ? u_half.x : u_half.y, at = len + (isAcross ? p.x : -p.y), on = felt(p);
  float left = 2. * len - at, gap = smoothstep(1.5 + .5 / u_dpr, 1.5 - .5 / u_dpr, mod(at, 6.)) * step(3., left);
  float end = smoothstep(3.5, 2.5, left), run = u_tap * exp(-pow((at - (1. - u_tap) * 2. * len) / 12., 2.));
  vec3 c = u_ink.rgb * mix(mix(.62, .8, at / (2. * len)), 1., max(on, end));
  c += (1. - c) * (end * mix(.25, .8, on) + run * .7);
  float o = max(d, 0.);
  vec3 glow = u_ink.rgb * u_ink.rgb * (.3 * exp(-o * .6) + .12 * exp(-o * .25)) * smoothstep(15., 8., o) * mix(.35, 1.2, on);
  float a = edge(d);
  // Between the lamps is their dark glass.
  return vec4(mix(c, u_ink.rgb * mix(.16, .26, on), gap) * a, a) + vec4(glow * (1. - a), 0.);
}
`;
