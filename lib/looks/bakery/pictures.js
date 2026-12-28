/** Iced: a thick, rounded edge that catches the light softly, on the least bit of a wobble. */
export const ICED = /* glsl */ `
vec4 picture(vec2 p) {
  float g = grown(1.1);
  float d = away(p) - g + (valueNoise(v_scene * .22) - .5) * mix(.7, .3, u_isArea), r = min(u_thick + g, 4.5);
  vec3 n = rounded(p, d, r);
  vec3 c = mix(u_ink.rgb, vec3(1., .96, .9), .07 * (1. - u_dark)) * (1. + .5 * lit(n));
  c += (1. - c) * shine(n, vec3(-.4, -.6, .8), .1) * smoothstep(-r, -r * .5, d) * .32;
  return over(vec4(c, 1.) * edge(d), over(shadow(p, vec2(.3, .8), .8, g, .2), shadow(p, vec2(.6, 1.9), 2., g, .1)));
}
`;
