/** Coloured foil pressed smooth over a card, with a sheen that goes by as the page scrolls. A line is lacquered wire. In a chart the sheen comes to the pointer. */
export const LACQUERED = /* glsl */ `
vec4 picture(vec2 p) {
  float g = grown(.7), isFoil = u_isArea * smoothstep(3., 7., u_thick);
  float d = away(p) - g, r = min(u_thick + g, 3.5);
  vec3 n = rounded(p, d, r);
  float at = v_scene.x + v_scene.y * .6 + u_windowTop * .5;
  float along = sin(at * .045) * .5 + .5;
  // Foil is never quite flat, which bends what it reflects.
  float bend = valueNoise(v_scene * .035) * 1.5 + valueNoise(v_scene * vec2(.11, .07) + 5.) * .5;
  // Counted from the middle of each piece, so two of one colour are as light as each other.
  float sheen = sin((p.x + p.y * .6 + u_windowTop * .5) * .05 + bend) * .5 + .5;
  float by = (p.x - u_pointer.x + (p.y - u_pointer.y) * .6 + bend * 6.) / 20.;
  sheen = mix(sheen, exp(-by * by * (1. - .7 * u_tap)), felt(p) * u_isArea);
  float band = smoothstep(.45, 1., sheen), dim = smoothstep(.45, 0., sheen);
  vec3 c = u_ink.rgb * (1. + .55 * lit(n));
  // A dark foil shines in its own colour, and a light one paler.
  vec3 bright = mix(min(u_ink.rgb * 1.7 + .04, 1.), vec3(1., .95, .84), .3 * light(u_ink.rgb) + .06);
  c = mix(c, bright, band * .5 * isFoil * mix(1., .6, u_hasText));
  c *= 1. - .15 * dim * isFoil;
  // A few creases, each a glint with a dark side.
  float crease = valueNoise(v_scene * vec2(.09, .16) + 11.) - valueNoise(v_scene * vec2(.09, .16) + vec2(11.07, 11.1));
  c *= 1. + crease * .28 * isFoil;
  c += vec3(1., .92, .76) * shine(n, vec3(-.3, -.75, .75), .16) * smoothstep(1., .55, -d / r) * (.16 + .4 * along * (1. - .5 * u_isArea));
  c += vec3(.9, .72, .4) * pow(max(n.y, 0.), 3.) * .14;
  return over(vec4(c, 1.) * edge(d), over(shadow(p, vec2(.4, .9), .8, g, .24), shadow(p, vec2(.8, 2.), 2., g, .1)));
}
`;
