/** Dough in its own colour: puffed up to the middle, matt, browned where it slopes, with the odd pore. A line is piped icing. In a chart it browns under a pointer, and gives when pressed. */
export const ICED = /* glsl */ `
vec4 picture(vec2 p) {
  float g = grown(1.1), isLoaf = u_isArea * smoothstep(4., 9., u_thick);
  float d = away(p) - g + (valueNoise(v_scene * .22) - .5) * mix(.7, .3, u_isArea);
  float r = min(u_thick + g, mix(4.5, 13., isLoaf));
  vec3 n = rounded(p, d, r);
  // Dough goes on rising past its shoulder, where icing lies flat.
  vec2 up = p / max(u_half, vec2(1.));
  n = normalize(mix(n, vec3(up * up * up * .75, .8), isLoaf * mix(.3, 1., smoothstep(.1, .5, clamp(-d / r, 0., 1.)))));
  vec2 from = (p - u_pointer) / 20.;
  // A finger leaves a dent, with a slope all round it.
  n = normalize(n + vec3(from * exp(-dot(from, from)) * -1.5 * u_tap * isLoaf, 0.));
  float t = clamp(-d / r, 0., 1.);
  vec3 c = mix(u_ink.rgb, vec3(1., .96, .9), .07 * (1. - u_dark)) * (1. + mix(.5, .42, isLoaf) * lit(n));
  float blotch = valueNoise(v_scene * .09 + 3.) - .5;
  float brown = smoothstep(.85, 0., t + blotch * .3) * isLoaf;
  c *= mix(vec3(1.), vec3(.86, .68, .52), brown * (.62 + .18 * felt(p)));
  float pore = smoothstep(.8, .9, valueNoise(v_scene * .55)) * isLoaf;
  c *= 1. - .1 * pore * smoothstep(.2, .7, t);
  c *= 1. + (valueNoise(v_scene * .9) - .5) * .05 * isLoaf;
  // Icing shines. A crust only glows, wide and faint.
  c += (1. - c) * shine(n, vec3(-.4, -.6, .8), .1) * smoothstep(-r, -r * .5, d) * .32 * (1. - isLoaf);
  c += (1. - c) * shine(n, vec3(-.3, -.5, .8), .22) * .16 * isLoaf;
  return over(vec4(c, 1.) * edge(d), over(shadow(p, vec2(.3, .8), .8, g, .2), shadow(p, vec2(.6, 1.9), 2., g, mix(.1, .16, isLoaf))));
}
`;
