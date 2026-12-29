/** Blown glass: clear in the middle, its colour gathered where it curves away, with a film of rainbow there, a window in one corner and the light it lets through in the other. In a chart a ring of rainbow follows the pointer, and spreads when pressed. */
export const BLOWN = /* glsl */ `
/** A point on a line is a bubble threaded on it: clear, so that the line shows through, with its colour in the skin. It swells a little when touched, and wobbles. */
vec4 bead(vec2 p) {
  float size = min(u_half.x, u_half.y), on = felt(p), d;
  p *= 1. + vec2(-1., 1.) * .2 * u_ring;
  d = length(p) - size + .6 - 1.2 * on;
  vec2 q = p / (size - .6 + 1.2 * on);
  float s = min(length(q), 1.);
  vec3 n = vec3(q, sqrt(max(1. - s * s, 0.)));
  float skin = pow(1. - n.z, 1.5), film = v_scene.x * .03 + v_scene.y * .05 + u_time * .5 * on + u_ring * .25;
  vec3 rainbow = .5 + .5 * cos(6.283 * (skin * 1.1 + q.y * .3 + film) + vec3(0., 2.1, 4.2));
  vec3 c = mix(mix(u_under.rgb, u_ink.rgb, .22), mix(u_ink.rgb, rainbow, .42), smoothstep(.25, .95, s));
  float a = mix(.45, .95, smoothstep(.3, .95, s));
  float window = shine(n, vec3(-.5, -.62, .6), .1), far = smoothstep(.45, .95, dot(normalize(q + .001), vec2(.55, .83))) * exp(-pow((s - .72) / .14, 2.));
  c = mix(c, vec3(1.), max(window * .95, far * .5));
  a = max(a, max(window * .95, far * .6));
  return over(vec4(c, 1.) * a * edge(d), vec4(u_ink.rgb, 1.) * shadow(p, vec2(.6, 2.2), 2.6, 0., .26).a * smoothstep(-2., 1., d));
}
/** A bar wobbles as a button does, but only across: how long it is has to stay true. */
vec2 wobbled(vec2 p) {
  vec4 q = upright(p);
  float by = 1. - u_ring * min(2.6 / q.z, .14) * sin(3.1416 * clamp(q.y / q.w, 0., 1.));
  return p * (u_chart > 1.5 ? vec2(1., by) : vec2(by, 1.));
}
vec4 picture(vec2 p) {
  if (isPoint()) return bead(p);
  if (isBar()) p = wobbled(p);
  float g = grown(.9), isGlass = u_isArea * smoothstep(4., 9., u_thick);
  float d = away(p) - g, r = min(u_thick + g, mix(7., 12., isGlass));
  vec3 n = rounded(p, d, r);
  float deepness = d;
  if (u_isBox * isGlass > .5) {
    vec4 glass = pillow(p, r);
    n = glass.xyz;
    deepness = max(d, glass.w);
  }
  float t = clamp(-deepness / r, 0., 1.);
  float film = .5 + .5 * sin(v_scene.x * .017 + v_scene.y * .026);
  vec3 c = mix(u_ink.rgb * .94, mix(u_ink.rgb, vec3(1.), .1), t);
  // How much glass is looked through: most of it at the rim.
  float deep = pow(1. - t, 1.6);
  vec3 clear = mix(u_ink.rgb, mix(vec3(1.), u_under.rgb, .5), mix(.2, .1, u_dark));
  c = mix(c, mix(clear, u_ink.rgb * mix(.82, .9, u_dark), deep), isGlass);
  float turn = atan(n.y, n.x) * 2. + film * 2. + (1. - t) * 3. + u_ring * 1.2;
  vec3 rainbow = .5 + .5 * cos(turn + vec3(0., 2.1, 4.2));
  c = mix(c, c + (rainbow - .45) * .2, isGlass * smoothstep(.75, .25, t) * smoothstep(0., .12, t));
  float ring = (length(p - u_pointer) - 15. - 45. * u_tap) / 7.;
  c += (.5 + .5 * cos(ring * 1.6 + vec3(0., 2.1, 4.2)) - .25) * exp(-ring * ring) * .28 * felt(p) * isGlass * t;
  c += (mix(vec3(.55, .85, 1.), vec3(1., .72, .95), film) - .75) * .2 * (1. - t) * (1. - isGlass);
  c += (1. - c) * shine(n, vec3(-.42, -.68, .6), .07) * mix(.55, .85, isGlass);
  c += (1. - c) * max(n.y, 0.) * mix(.22, .1, isGlass);
  c += (1. - c) * shine(n, vec3(.45, .6, .66), .12) * .34 * isGlass;
  return over(vec4(c, 1.) * edge(d), over(shadow(p, vec2(.3, .9), 1., g, .08), vec4(u_ink.rgb, 1.) * shadow(p, vec2(.5, 1.8), 2.4, g, mix(.2, .34, isGlass)).a));
}
#define OWN_WASH
/** The fill under a line is the glass of the bars, blown thin: clear in the middle, with its colour and a film of rainbow gathered where it curves away. A ring follows the pointer. */
vec4 wash(vec2 p) {
  float d = away(p), by = fallen(p), on = felt(p), r = 13.;
  vec3 n = rounded(p, d, r);
  float t = clamp(-d / r, 0., 1.), deep = pow(1. - t, 1.6);
  float film = .5 + .5 * sin(v_scene.x * .017 + v_scene.y * .026);
  vec3 rainbow = .5 + .5 * cos(atan(n.y, n.x) * 2. + film * 2. + (1. - t) * 3. + vec3(0., 2.1, 4.2));
  vec3 c = mix(u_ink.rgb, rainbow, .5 * smoothstep(.8, .3, t) * smoothstep(0., .12, t));
  float a = .2 + .5 * deep + .22 * exp(-by / 40.);
  // A long window lies along under the line, and the light it lets through low down.
  float window = exp(-pow((by - 6.5) / 1.6, 2.)) * (.35 + .4 * film);
  c = mix(c, vec3(1.), window * .8);
  a = max(a, window * mix(.8, .45, u_dark));
  float ring = (length(p - u_pointer) - 17. - 45. * u_tap) / 7.;
  c = mix(c, .5 + .5 * cos(ring * 1.6 + vec3(0., 2.1, 4.2)), exp(-ring * ring) * .6 * u_touch);
  a = min(a + exp(-ring * ring) * .22 * u_touch, 1.);
  return dense(vec4(c, 1.) * a * edge(d));
}
`;
