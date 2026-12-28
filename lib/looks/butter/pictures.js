/** Spread with a knife: soft shoulders that let light through, and faint strokes across it. */
export const MARGARINE = /* glsl */ `
vec4 picture(vec2 p) {
  float g = grown(.8);
  float d = away(p) - g + (valueNoise(v_scene * .16) - .5) * mix(.5, .2, u_isArea), r = min(u_thick + g, 6.);
  vec3 n = rounded(p, d, r);
  float t = clamp(-d / r, 0., 1.);
  float stroke = valueNoise(v_scene * vec2(.018, .2)) - .5;
  vec3 c = u_ink.rgb * (1. + stroke * .05 * t + .22 * lit(n));
  // Light gets through where it is thin.
  c = mix(mix(c, vec3(1., .93, .62), mix(.12, .1, u_dark)), c, smoothstep(0., .8, t));
  c += (1. - c) * shine(n, vec3(-.4, -.62, .74), .14) * smoothstep(1., .5, t) * .28;
  return over(vec4(c, 1.) * edge(d), shadow(p, vec2(.4, 1.2), 1.6, g, .13));
}
`;
