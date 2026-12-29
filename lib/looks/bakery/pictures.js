/** Dough in its own colour: puffed up to the middle, matt, browned where it slopes, with the odd pore. A line is piped icing. In a chart a point on a line is a bun, and a bar a crepe cake. */
export const ICED = /* glsl */ `
/** A bar is a crepe cake: thin crepes, each a little browner at its edge, with cream between. Pressed, the cream comes out. */
vec4 crepes(vec2 p) {
  vec4 q = upright(p);
  float tall = q.w, wide = q.z, count = max(1., floor(tall / 5. + .5)), pitch = tall / count, on = felt(p);
  // None lies quite flat, but the first and last do, so the bar is as long as it was.
  float sag = (valueNoise(vec2((u_chart > 1.5 ? v_scene.y : v_scene.x) * .05, q.y * .045)) - .5) * 1.6 * smoothstep(0., 5., q.y) * smoothstep(0., 5., tall - q.y);
  float at = clamp((q.y + sag) / pitch, .001, count - .001), id = floor(at), y = (at - id) * pitch;
  float seed = hash(vec2(id, floor(v_scene.x - q.x)));
  float cream = 1.2 + .4 * on + .9 * u_tap, isCream = step(id, count - 1.5) * smoothstep(pitch - cream - .5, pitch - cream + .5, y) * smoothstep(pitch, pitch - .8, y);
  // The ends of the crepes are uneven, and the cream stops short of them.
  float d = max(away(p), abs(q.x) - wide + .2 + .8 * seed + .7 * isCream * (1. - u_tap));
  float up = clamp(y / (pitch - cream), 0., 1.), bulge = 1. - pow(abs(2. * up - 1.), 2.4);
  vec3 c = u_ink.rgb * (.9 + .13 * bulge + .07 * (seed - .5));
  c *= mix(vec3(1.), vec3(.86, .7, .54), .14 * smoothstep(.42, .75, valueNoise(vec2(v_scene.x * .16, id * 5.))) * (1. - bulge * .6) + .4 * smoothstep(-5., 0., d));
  c += (1. - c) * .07 * smoothstep(.55, .95, up) * (1. - isCream);
  vec3 filling = mix(u_ink.rgb, mix(vec3(1., .97, .91), vec3(.95, .9, .82), u_dark), .34);
  c = mix(c, filling * (.9 + .1 * smoothstep(pitch, pitch - cream, y)), isCream);
  c += (1. - c) * .1 * on;
  return over(vec4(c, 1.) * edge(d), over(shadow(p, vec2(.3, .8), .8, -.6, .2), shadow(p, vec2(.6, 1.9), 2., -.6, .14)));
}
vec4 picture(vec2 p) {
  if (isBar()) return crepes(p);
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
#define OWN_WASH
/** The fill under a line is the bars' crepes, lying along the line, in a paler batter. By the pointer they are lit, and pressed, the cream comes out. */
vec4 wash(vec2 p) {
  float d = away(p), by = fallen(p), near_ = exp(-pow((p.x - u_pointer.x) / 44., 2.)) * u_touch, x = v_scene.x;
  const float pitch = 7.;
  float y = by + (valueNoise(vec2(x * .045, by * .045)) - .5) * 1.8, id = floor(y / pitch), up = 1. - fract(y / pitch);
  float cream = .2 + .1 * near_ * u_tap, isCream = smoothstep(cream + .1, cream - .1, up) * smoothstep(0., .1, up);
  vec3 batter = mix(mix(u_under.rgb, vec3(1., .93, .8), .3 * (1. - u_dark)), u_ink.rgb, mix(.4, .5, u_dark));
  float at = clamp((up - cream) / (1. - cream), 0., 1.), bulge = 1. - pow(abs(2. * at - 1.), 2.4);
  vec3 c = batter * (.95 + .06 * bulge + .05 * (hash(vec2(id, 3.)) - .5));
  c = mix(c, mix(batter, mix(vec3(1., .97, .91), vec3(.95, .9, .82), u_dark), .22 - .1 * u_dark), isCream);
  c += (1. - c) * (.14 + .1 * u_tap) * near_;
  return dense(over(vec4(c, 1.) * edge(d), shadow(p, vec2(.5, 1.6), 2., 0., .14)));
}
`;
