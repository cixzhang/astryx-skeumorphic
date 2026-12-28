/** A pat of coloured butter: soft shoulders, strokes of the knife, and light getting through where it is thin. A tile is wrapped, with the waxed paper folded in at both ends. A round one, or a bar in a chart, is not. There it softens under a pointer, and runs when pressed. */
export const MARGARINE = /* glsl */ `
vec4 picture(vec2 p) {
  float g = grown(.8), isPat = u_isArea * smoothstep(5., 9., u_thick);
  float d = away(p) - g + (valueNoise(v_scene * .16) - .5) * mix(.5, .2, u_isArea), r = min(u_thick + g, 6.);
  vec3 n = rounded(p, d, r);
  float t = clamp(-d / r, 0., 1.);
  // A knife leaves long ridges, a little out of true.
  vec2 along = vec2(v_scene.x + v_scene.y * .16, v_scene.y - v_scene.x * .1) * vec2(.014, .17);
  float ridge = valueNoise(along) - valueNoise(along + vec2(0., .22));
  vec2 from = (p - u_pointer) / vec2(26., 34.);
  float warm = felt(p) * exp(-dot(from, from) * mix(1., .35, u_tap));
  vec3 c = u_ink.rgb * (1. + ridge * mix(.12, .24, isPat) * t * (1. - warm) + .22 * lit(n));
  // Where it has melted it is smooth and wet.
  c += (1. - c) * warm * t * (.24 + .16 * u_tap);
  c = mix(mix(c, vec3(1., .93, .62), mix(.14, .1, u_dark)), c, smoothstep(0., .8, t));
  c += (1. - c) * shine(n, vec3(-.4, -.62, .74), .14) * smoothstep(1., .5, t) * .24;
  // Milky paper over the ends of a tile, with the crease it was folded along.
  float isTile = u_isBox * isPat * step(2., min(min(u_radii.x, u_radii.y), min(u_radii.z, u_radii.w))) * step(14., u_half.x) * step(max(max(u_radii.x, u_radii.y), max(u_radii.z, u_radii.w)), min(u_half.x, u_half.y) * .7) * step(u_half.y * .95, u_half.x) * step(u_half.x, u_half.y * 7.);
  float wide = clamp(u_half.x * .2, 4., 11.);
  float lean = (p.y / u_half.y) * sign(p.x) * -1.6 + (valueNoise(vec2(v_scene.y * .13, 3.)) - .5) * 1.4;
  float inEnd = abs(p.x) - (u_half.x - wide + lean);
  float paper = smoothstep(-.4, .4, inEnd) * isTile;
  c = mix(c, vec3(1., .985, .94), paper * mix(.3, .16, u_dark) * (.75 + .5 * valueNoise(vec2(p.y * .3 + 9., p.x * .05))));
  c *= 1. - .16 * exp(-max(-inEnd, 0.) * 1.1) * step(inEnd, 0.) * isTile;
  return over(vec4(c, 1.) * edge(d), shadow(p, vec2(.4, 1.2), 1.6, g, .13));
}
`;
