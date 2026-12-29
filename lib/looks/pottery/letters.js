/** Cobalt under wet glaze: each letter runs into the clay as the glaze reaches it, then draws together. */
export const BRUSHED = /* glsl */ `
vec4 inscribed(vec2 p) {
  float is = smoothstep(-1., 1., under(p)), age = max(since(p), 0.), wet = is * u_moved * exp(-age / 34.);
  // The glaze bends what is under its front.
  vec2 at = p + vec2(u_way * 3.4, (valueNoise(p * .16) - .5) * 4.) * wet;
  vec4 w = written(at);
  float halo = near(at, 2. + 6. * wet) * (.75 + .5 * valueNoise(p * .35));
  vec3 cobalt = mix(vec3(.13, .28, .62), vec3(.62, .78, 1.), u_dark);
  float glint = u_moved * is * exp(-pow((age - 9.) / 5., 2.));
  return over(vec4(mix(w.rgb, cobalt * w.a, min(wet * 1.3, 1.)) + vec3(.35) * w.a * glint, w.a), vec4(cobalt, 1.) * min(halo * wet * 1.5, .75));
}
`;
