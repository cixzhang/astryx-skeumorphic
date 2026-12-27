/** Pressed into the paper like the headings: a hollow with a shaded wall, a crease round it, and a lit lip. */
export const STAMPED = /* glsl */ `
vec4 icon(vec2 p) {
  vec3 c = paint(p);
  float isPale = max(u_dark, smoothstep(.45, .75, light(u_ink.rgb))); // White, on a dark part.
  float lip = laid(p, vec2(.6, .95), .4) * mix(.95, .13, isPale);
  float crease = laid(p, vec2(1.2, 1.8), 1.5) * mix(.17, .22, isPale);
  vec4 paper = over(vec4(vec3(1.), 1.) * lip * (1. - c.z), vec4(0., 0., 0., crease));
  float rim = laid(p, vec2(-.6, -.8), .7) * (1. - c.z) * mix(.13, .4, isPale);
  paper = over(paper, vec4(0., 0., 0., rim));
  vec4 ink = flatIcon(c);
  // The upper left wall keeps the light from the floor. The far side of the floor gets it.
  float shade = c.x * (1. - laid(p, vec2(.6, .8), .5));
  float floor_ = c.x * (1. - laid(p, vec2(-.6, -.8), .6));
  ink.rgb += (1. - ink.rgb) * floor_ * mix(.2, .25, isPale);
  ink.rgb *= 1. - shade * mix(.55, .22, isPale);
  return over(ink, paper);
}
`;
