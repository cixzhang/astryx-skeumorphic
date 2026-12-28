/** Blown from coloured film: clear in the middle, deeper where it curves away, with one round light. */
export const BLOWN = /* glsl */ `
vec4 picture(vec2 p) {
  float g = grown(.9);
  float d = away(p) - g, r = min(u_thick + g, 7.);
  vec3 n = rounded(p, d, r);
  float t = clamp(-d / r, 0., 1.);
  float film = .5 + .5 * sin(v_scene.x * .017 + v_scene.y * .026);
  vec3 c = mix(u_ink.rgb * .94, mix(u_ink.rgb, vec3(1.), .1), t);
  c += (mix(vec3(.55, .85, 1.), vec3(1., .72, .95), film) - .75) * .2 * (1. - t);
  c += (1. - c) * shine(n, vec3(-.42, -.68, .6), .07) * .55;
  c += (1. - c) * max(n.y, 0.) * .22;
  return over(vec4(c, 1.) * edge(d), over(shadow(p, vec2(.3, .9), 1., g, .08), vec4(u_ink.rgb, 1.) * shadow(p, vec2(.5, 1.8), 2.4, g, .2).a));
}
`;
