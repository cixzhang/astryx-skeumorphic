/** Coloured foil pressed smooth over a card, with a sheen that goes by as the page scrolls. A line is lacquered wire. In a chart the sheen comes to the pointer. */
export const LACQUERED = /* glsl */ `
/** Ribbon of gold foil, or of ivory satin on a gold box. \`at\` runs across it from -1 to 1. */
vec3 ribbon(float at, float along, vec2 p) {
  float glint = pow(.5 + .5 * sin(along * .07 + u_windowTop * .05 + at * .9), 3.);
  glint = mix(glint, exp(-dot(p - u_pointer, p - u_pointer) / 260.), felt(p));
  float isGold = smoothstep(.12, .3, u_ink.r - u_ink.b) * smoothstep(.1, .25, u_ink.g - u_ink.b);
  vec3 dim = mix(vec3(.62, .43, .15), vec3(.78, .71, .6), isGold), pale = mix(vec3(1., .93, .7), vec3(1., .99, .95), isGold);
  return mix(dim, pale, .28 + .22 * cos(at * 3.) + .5 * glint) * (1. - .22 * smoothstep(.72, 1., abs(at)));
}
/** A bar is a gift box: foil paper, a lid that throws its shade on the box, and a ribbon up the middle. Under a pointer the lid lifts a little, and a press shuts it. */
vec4 gift(vec2 p, vec4 foil) {
  vec4 q = upright(p);
  float on = felt(p) * (1. - u_tap), d = away(p), lid = clamp(q.w * .3, 4., 11.), from = q.y - (q.w - lid);
  vec3 c = foil.rgb / max(foil.a, .001);
  float isLid = smoothstep(-.4, .4, from), gap = 1.6 * on;
  // The box is a little narrower than its lid.
  float in_ = 1.4 * (1. - isLid), side = abs(q.x) - q.z + in_;
  d = max(d, side);
  float wide = clamp(q.z * .16, 2., 5.), band = abs(q.x) / wide, isBand = smoothstep(1. + .5 / wide, 1. - .5 / wide, band);
  c *= 1. - .22 * exp(-pow((abs(q.x) - wide) / 1.4, 2.)) * step(1., band);
  c = mix(c, ribbon(q.x / wide, q.y + 40. * isLid, p), isBand);
  c = mix(c * (1. - (.5 + .2 * on) * exp(min(from + gap, 0.) * mix(.42, .28, on)) * (1. - isLid)), c + (1. - c) * (.1 + .3 * exp(-pow((q.w - q.y - 1.2) / .9, 2.)) + .16 * exp(-pow((from - .8) / .7, 2.))), isLid);
  c = mix(c, c * .35, (1. - isLid) * smoothstep(-gap - .4, -gap + .4, from) * step(.05, gap));
  c *= 1. - .16 * smoothstep(-5., 0., side) * step(0., q.x) * (1. - isBand);
  return over(vec4(c, 1.) * edge(d), over(shadow(p, vec2(.4, .9), .8, -.8, .24), shadow(p, vec2(.8, 2.), 2., 0., .12)));
}
vec4 foiled(vec2 p) {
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
vec4 picture(vec2 p) { return isBar() ? gift(p, foiled(p)) : foiled(p); }
`;
