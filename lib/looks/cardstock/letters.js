/** Pressed into the card as it passes, deepest at first, with light on the lower edge of each stroke. */
export const EMBOSSED = /* glsl */ `
vec4 inscribed(vec2 p) {
  float is = smoothstep(-1., 1., under(p)), age = max(since(p), 0.), deep = is * u_moved * (.45 + .55 * exp(-pow((age - 26.) / 26., 2.)));
  vec4 w = written(p);
  vec2 by = vec2(.6, 1.15);
  float below = word(p - by).a * (1. - w.a), above = max(w.a - word(p - by).a, 0.);
  vec3 c = mix(w.rgb, w.rgb * .55, above * deep) + vec3(.16) * w.a * deep * (1. - above) * (1. - u_dark);
  vec4 edge = vec4(1.) * below * deep * mix(.95, .3, u_dark) + vec4(0., 0., 0., 1.) * word(p + by).a * (1. - w.a) * (1. - below) * deep * mix(.26, .5, u_dark);
  return over(vec4(c, w.a), edge);
}
`;
