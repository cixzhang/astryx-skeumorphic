/** Spread by the knife: each letter goes soft under the edge of the pat, is drawn along with it, and sets again. */
export const MELTED = /* glsl */ `
vec4 inscribed(vec2 p) {
  float is = smoothstep(-1., 1., under(p)), age = max(since(p), 0.), soft = is * u_moved * exp(-age / 30.);
  float thread = valueNoise(vec2(p.y * .3, 3.)), drip = valueNoise(vec2(p.x * .16, 5.));
  // The top of a stroke stays where it was, and what melts sags away from it.
  vec2 sag = vec2(u_way * 5. * thread, 1.5 + 5. * drip) * soft;
  float a = max(word(p).a * (1. - .45 * soft), min(near(p - sag * .5, .6 + 2.2 * soft) * 1.7, 1.) * min(soft * 2.5, 1.) * .85);
  a = max(a, near(p - sag, .6 + 1.6 * soft) * soft * .8);
  return vec4(mix(u_plain, u_chosen, is), 1.) * a;
}
`;
