/** Cut from coloured paper and laid down: a soft cut edge, a little fibre, and the shade of one sheet's thickness. In a chart it lifts under a pointer, and lies down when pressed. */
export const PAPER_PIECE = /* glsl */ `
vec4 picture(vec2 p) {
  float g = grown(.7);
  float d = away(p) - g + (valueNoise(v_scene * .7) - .5) * .3;
  vec3 c = u_ink.rgb * (1. + (valueNoise(v_scene * vec2(1.7, 2.3)) - .5) * .05 + (valueNoise(v_scene * vec2(.05, .9)) - .5) * .03);
  float cut = dot(outward(p), normalize(vec2(-.5, -.8))) * smoothstep(-1.1, -.1, d);
  c += cut * mix(.1, .07, u_dark);
  float up = felt(p) * (1. - u_tap);
  c += (1. - c) * .13 * up;
  return over(vec4(c, 1.) * edge(d), over(shadow(p, vec2(.4, .8), .7, g, mix(.2, .4, u_dark)), shadow(p, vec2(.8, 2.) + vec2(.6, 1.6) * up, 2.2 + 1.8 * up, g, mix(.1, .22, u_dark) * (1. + .6 * up))));
}
#define OWN_WASH
/** The fill under a line is cut paper, three sheets stacked neatly, each a little lower and a shade deeper. The front ones slide down a little under a pointer. */
vec4 wash(vec2 p) {
  float d = away(p), by = fallen(p), on = felt(p);
  float fibre = (valueNoise(v_scene * vec2(1.7, 2.3)) - .5) * .05 + (valueNoise(v_scene * vec2(.05, .9)) - .5) * .02;
  vec3 page = mix(u_under.rgb, vec3(1.), .3 * (1. - u_dark)), c = mix(page, u_ink.rgb, .26);
  for (int i = 1; i < 3; i++) {
    float n = float(i), cut = by - 4. - n * (8. + 3. * on);
    c *= 1. - .13 * exp(-max(-cut, 0.) * .5) * step(cut, 0.);
    c = mix(c, mix(page, u_ink.rgb, .26 + .12 * n), smoothstep(-.5, .5, cut));
    c += (1. - c) * mix(.3, .12, u_dark) * exp(-pow((cut - .9) / .7, 2.));
  }
  return dense(over(vec4(c * (1. + fibre), 1.) * edge(d), shadow(p, vec2(.6, 1.6), 2., 0., .14)));
}
`;
