/** Laid on in glaze: it pools thicker in the middle, thins at the edge, and shines once. In a chart light comes through it by the pointer. */
export const GLAZED = /* glsl */ `
vec4 picture(vec2 p) {
  float g = grown(.8);
  float d = away(p) - g, r = min(u_thick + g, 4.);
  vec3 n = rounded(p, d, r);
  float pool = valueNoise(v_scene * .021) * .6 + valueNoise(v_scene * .05 + 7.) * .4;
  float t = smoothstep(0., 1., -d / max(r, .01));
  vec3 c = mix(u_ink.rgb * .87, u_ink.rgb * (.97 + .08 * pool), t);
  c += (1. - c) * shine(n, vec3(-.38, -.62, .8), .05) * .7;
  c += (1. - c) * .14 * max(n.y, 0.);
  // Where it says something the glaze is thin, and light comes through.
  c += (1. - c) * .16 * u_isSignal * t * mix(.6, 1., u_dark);
  vec2 from = (p - u_pointer) / 46.;
  c += (1. - c) * felt(p) * t * (.08 + .3 * exp(-dot(from, from)) + .2 * u_tap);
  float d2 = max(d, 0.);
  vec4 bleed = vec4(u_ink.rgb, 1.) * .14 * exp(-d2 * .9) * smoothstep(8., 4., d2);
  return over(vec4(c, 1.) * edge(d), over(shadow(p, vec2(.3, .8), .9, g, .14), bleed));
}
`;
