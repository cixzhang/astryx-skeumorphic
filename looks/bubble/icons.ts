/** A bead of water in the shape of the line: a film of colour at its edge, a glint above, and light gathered below. */
export const BEAD = /* glsl */ `
vec3 hues(float t) { return .5 + .5 * cos(6.28318 * (t + vec3(0., .33, .67))); }
vec4 icon(vec2 p) {
  vec3 c = paint(p);
  float isPale = smoothstep(.45, .75, light(u_ink.rgb));
  float d = away(p);
  vec2 n = outward(p);
  float facing = dot(n, normalize(vec2(-.6, -.8)));
  float edge = smoothstep(-1.2, -.1, d);
  vec4 ink = flatIcon(c);
  float turn = atan(n.y, n.x) / 6.28318;
  float t = turn + v_local.y / u_size * .7 + (v_scene.y + u_windowTop) / u_windowHeight;
  vec3 film = hues(t);
  // As bright as the ink it is on, so the line keeps its weight.
  vec3 tinted = mix(film * (.3 + .55 * light(u_ink.rgb)), .72 + .28 * film, isPale);
  ink.rgb = mix(ink.rgb, tinted * c.x, edge * mix(.16, .4, isPale));
  float glint = smoothstep(.35, .95, facing) * smoothstep(-1.1, -.45, d) * smoothstep(.1, -.35, d);
  ink.rgb += c.x * glint * mix(.26, .7, isPale) * (1. - ink.rgb);
  // Water bends light into the shade it throws.
  float shade = laid(p, vec2(.6, 1.2), 1.1) * mix(.16, .3, max(u_dark, isPale));
  float caustic = laid(p, vec2(.7, 1.5), .5) * mix(.5, .12, max(u_dark, isPale));
  vec4 below = over(vec4(mix(vec3(1.), film, .1), 1.) * caustic * (1. - c.z), vec4(vec3(.1, .2, .3) * shade, shade));
  return over(ink, below);
}
`;
