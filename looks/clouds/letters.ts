/** Lost in the mist at the edge of the cloud, and clear again once it is over them. */
export const VEILED = /* glsl */ `
vec4 inscribed(vec2 p) {
  float age = since(p), wide = 2. * u_piece.z;
  float mist = u_moved * max(exp(-pow((age - 4.) / 15., 2.)), exp(-pow((age - wide + 4.) / 15., 2.)));
  vec2 drift = (vec2(valueNoise(p * .045 + u_time * .5), valueNoise(p * .045 + 40. - u_time * .4)) - .5) * vec2(12., 8.);
  vec2 at = p + drift * mist;
  vec3 c = mix(u_plain, u_chosen, smoothstep(-6., 6., under(p)));
  float a = mix(word(at).a, near(at, .6 + 3.4 * mist) * 1.25, min(mist * 1.6, 1.)) * (1. - .7 * mist);
  return vec4(mix(c, vec3(1.), .25 * mist * (1. - u_dark)), 1.) * min(a, 1.);
}
`;
