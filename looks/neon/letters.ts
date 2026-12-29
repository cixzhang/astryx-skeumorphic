/** Lit by the lamp as it goes by: letters near it glow, and those it is behind stand out dark. */
export const LIT_UP = /* glsl */ `
vec4 inscribed(vec2 p) {
  float in_ = under(p), is = smoothstep(-1., 1., in_), off = max(-in_, 0.), light = u_moved * (1. - is) * exp(-off / 34.);
  vec4 w = written(p);
  // Its tail is still warm.
  light *= mix(1., 1.5, step(0., since(p)));
  vec3 lamp = vec3(1., .56, .16);
  vec3 c = mix(w.rgb, mix(lamp, vec3(1., .93, .78), .55 * min(light, 1.)) * w.a, min(light * 1.4, 1.));
  float halo = near(p, 7.) * light * 1.7 + near(p, 3.) * light * .5;
  // The lamp eats a little into the letters over it.
  c += lamp * w.a * is * u_moved * .16;
  return vec4(c + lamp * halo * (1. - w.a), max(w.a, min(halo * .4, 1.)));
}
`;
