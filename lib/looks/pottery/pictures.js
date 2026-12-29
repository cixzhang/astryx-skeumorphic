/** Laid on in glaze: it pools thicker in the middle, thins at the edge, and shines once. In a chart light comes through it by the pointer. */
export const GLAZED = /* glsl */ `
vec4 picture(vec2 p) {
  float g = grown(.8);
  float d = away(p) - g, isPot = u_isArea * smoothstep(4., 9., u_thick), r = min(u_thick + g, mix(4., 9., isPot));
  // Turned over at the edge as a dish is, right round its corners.
  vec3 n = u_isBox * isPot > .5 ? pillow(p, r).xyz : rounded(p, d, r);
  float pool = valueNoise(v_scene * .021) * .6 + valueNoise(v_scene * .05 + 7.) * .4;
  float t = smoothstep(0., 1., -d / max(r, .01));
  vec3 c = mix(u_ink.rgb * .87, u_ink.rgb * (.97 + .08 * pool), t);
  c *= 1. + .5 * lit(n) * isPot;
  c += (1. - c) * shine(n, vec3(-.38, -.62, .8), .05) * mix(.7, .5, isPot);
  // A window, bent over the shoulder.
  c += (1. - c) * smoothstep(.62, .8, dot(n, normalize(vec3(-.8, -.35, .62)))) * smoothstep(.985, .9, n.z) * .2 * isPot;
  c += (1. - c) * .14 * max(n.y, 0.);
  // Where it says something the glaze is thin, and light comes through.
  c += (1. - c) * .16 * u_isSignal * t * mix(.6, 1., u_dark);
  vec2 from = (p - u_pointer) / 46.;
  c += (1. - c) * felt(p) * t * (.08 + .3 * exp(-dot(from, from)) + .2 * u_tap);
  float d2 = max(d, 0.);
  vec4 bleed = vec4(u_ink.rgb, 1.) * .14 * exp(-d2 * .9) * smoothstep(8., 4., d2);
  return over(vec4(c, 1.) * edge(d), over(shadow(p, vec2(.3, .8), .9, g, .14), bleed));
}
#define OWN_WASH
/** The fill under a line is a thin porcelain plate dipped in glaze: thick where it has gathered along the line, and thinner all the way down to white clay. Light comes through it by the pointer. */
vec4 wash(vec2 p) {
  float d = away(p), by = fallen(p), on = felt(p);
  vec3 n = rounded(p, d, 9.);
  float pool = valueNoise(v_scene * .021) * .6 + valueNoise(v_scene * .05 + 7.) * .4 - .5;
  float glaze = exp(-pow(max(by - 5., 0.) / 62., 1.3));
  vec3 clay = mix(vec3(.965, .97, .968), vec3(.27, .285, .32), u_dark);
  vec3 c = mix(clay, u_ink.rgb, .1 + (.62 + .22 * pool) * glaze);
  c *= 1. + .4 * lit(n);
  // A wet light, long and soft, lies along under the line.
  c += (1. - c) * mix(.4, .22, u_dark) * exp(-pow((by - 9.) / 2.2, 2.)) * (.6 + pool);
  vec2 from = (p - u_pointer) / 44.;
  c += (1. - c) * on * mix(vec3(.9, 1., .97), vec3(1.), .5) * (.1 + .5 * exp(-dot(from, from)) + .2 * u_tap);
  return dense(over(vec4(c, 1.) * edge(d) * .96, shadow(p, vec2(.5, 1.6), 2., 0., .14)));
}
`;
