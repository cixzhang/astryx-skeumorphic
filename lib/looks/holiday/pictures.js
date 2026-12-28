/** Enamel over metal. A line is a wire, whose shine moves along it as the page scrolls. */
export const LACQUERED = /* glsl */ `
vec4 picture(vec2 p) {
  float g = grown(.7);
  float d = away(p) - g, r = min(u_thick + g, 3.5);
  vec3 n = rounded(p, d, r);
  float along = sin((v_scene.x + v_scene.y * .6 + u_windowTop * .5) * .045) * .5 + .5;
  vec3 c = u_ink.rgb * (1. + .55 * lit(n));
  c += vec3(1., .92, .76) * shine(n, vec3(-.3, -.75, .75), .16) * smoothstep(1., .55, -d / r) * (.16 + .4 * along * (1. - .5 * u_isArea));
  c += vec3(.9, .72, .4) * pow(max(n.y, 0.), 3.) * .14;
  return over(vec4(c, 1.) * edge(d), over(shadow(p, vec2(.4, .9), .8, g, .24), shadow(p, vec2(.8, 2.), 2., g, .1)));
}
`;
