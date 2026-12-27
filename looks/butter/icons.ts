/** Pressed into soft butter with a warm stamp: smooth walls, a shine at the foot of each. White ones are enamel. */
export const PRESSED = /* glsl */ `
vec4 icon(vec2 p) {
  vec3 c = paint(p);
  float isPale = smoothstep(.6, .85, light(u_ink.rgb)) * (1. - u_dark);
  float d = away(p);
  float facing = dot(outward(p), normalize(vec2(-.6, -.8)));
  vec4 ink = flatIcon(c);
  float wall = smoothstep(-1.3, 0., d);
  float side = mix(1., -1., isPale); // A hollow is dark where a ridge is lit.
  ink.rgb *= 1. - .34 * wall * max(facing * side, 0.);
  ink.rgb += c.x * .32 * wall * max(-facing * side, 0.) * (1. - u_ink.rgb);
  float lip = laid(p, vec2(.6, .9), .7) * mix(.8, .16, u_dark) * (1. - isPale);
  float melt = laid(p, vec2(0.), 2.2) * .13 * (1. - isPale);
  vec4 pat = over(vec4(1., 1., .9, 1.) * lip, vec4(vec3(.62, .45, .05) * melt, melt));
  vec4 shadow = vec4(0., 0., .15, 1.) * laid(p, vec2(.4, .9), .9) * .32 * isPale;
  return over(ink, pat + shadow);
}
`;
