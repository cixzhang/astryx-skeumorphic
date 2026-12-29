/** A pat of coloured butter: soft shoulders, strokes of the knife, and light getting through where it is thin. A tile is wrapped, with the waxed paper folded in at both ends. A round one is not. */
export const MARGARINE = /* glsl */ `
float grain(vec2 p) { return valueNoise(p + v_scene - v_local); }
/** Butter where it is thick, and where light comes out of the side of it. */
vec3 churned() { return mix(vec3(1., .915, .53), vec3(.93, .74, .3), u_dark); }
/** How far paper has gathered in pleats that point at a finger. */
vec2 pleats(vec2 to, float reach, float by) {
  float angle = atan(to.y, to.x), saw = fract(angle * 1.7507 + sin(angle * 2.) * .45 + sin(angle * 3.) * .35);
  float ring = smoothstep(8., 17., reach) * exp(-max(reach - 15., 0.) / 13.) * by;
  return vec2(-to.y, to.x) / max(reach, 1.) * (saw < .3 ? .46 : -.16) * ring * smoothstep(0., 2., min(saw, 1. - saw) * reach / 1.7507);
}
/** How far butter has melted into the paper by a finger, and how near this is to the end of that. */
vec2 melted(vec2 to, float on) {
  float line = (11. + 7. * on + 15. * u_tap) * (1. + (valueNoise(normalize(to + .001) * 1.7 + 20.) - .5) * .34) - length(to * vec2(.86, 1.1));
  return vec2(smoothstep(-1.2, 1.2, line), exp(-abs(line - .6) / .9)) * on;
}
/** A bar is a stick wrapped as a main button is: waxed paper printed in its colour, folded over at both ends, on butter that shows round the print and down the side. It melts under a pointer, and lies flatter when pressed. */
vec4 wrapped(vec2 p) {
  float on = felt(p), wall = min(3. - 1.8 * u_tap, u_half.y * .3), d = away(p), wide = min(u_half.x, u_half.y);
  // The face stands above its side, all of it inside the bar.
  vec2 half_ = u_half - vec2(0., wall * .5), at = p + vec2(0., wall * .5);
  vec4 radii = max(u_radii, vec4(min(3.5, wide * .5)));
  float face = roundedBox(at, half_, radii), inset = -face;
  d = max(d, roundedBox(p, u_half, radii));
  vec4 q = u_chart > 1.5 ? vec4(at.y, at.x + half_.x, half_.y, 2. * half_.x) : vec4(at.x, half_.y - at.y, half_.x, 2. * half_.y);
  vec2 to = p - u_pointer;
  float reach = length(to), isFace = smoothstep(.4, -.4, face * u_dpr);
  float isTop = step(q.w, 2. * q.y), end = mix(q.y, q.w - q.y, isTop), side = isTop * 2. - 1., across = q.x / q.z;
  float ends = min(9., q.w * .22), seed = hash(vec2(floor(v_scene.x - p.x), side)), flap = ends + mix(-1., .6, seed) + q.x * side * mix(.03, .09, seed) - 1.9 * across * across - end;
  float onFlap = smoothstep(-.6, .6, flap) * isFace, tucked = exp(-max(-flap, 0.) / 2.1) * (1. - onFlap) * isFace;
  vec2 wet = melted(to, on) * isFace;
  // It rolls over at the edge, and the sheet gives a little.
  float t = clamp(1. - inset / 4.6, 0., 1.), roll = t * t * (1.6 - .6 * t) * .66;
  vec2 e = vec2(1.5, 0.), g = (p + v_scene - p) * .1;
  vec2 slope = vec2(valueNoise(g - e.xy * .1) - valueNoise(g + e.xy * .1), valueNoise(g - e.yx * .1) - valueNoise(g + e.yx * .1)) * .1;
  slope += pleats(to, reach, u_tap) - to * .05 * exp(-reach * reach / 230.) * u_tap;
  vec2 out_ = vec2(roundedBox(at + e.xy, half_, radii) - roundedBox(at - e.xy, half_, radii), roundedBox(at + e.yx, half_, radii) - roundedBox(at - e.yx, half_, radii)) / 3.;
  vec3 n = normalize(vec3(out_ * sin(roll) + slope, cos(roll)));
  vec3 butter = churned();
  // The print stops short of the edge. Doubled paper shows a little pale through it.
  float print = smoothstep(.2, 3.4, inset) * (1. - .16 * onFlap);
  vec3 c = mix(mix(butter, vec3(1., .985, .9), .35 * (1. - u_dark)), u_ink.rgb, print);
  c = mix(c, vec3(1.), onFlap * .06 * (1. - u_dark));
  c *= 1. + .5 * lit(n);
  c *= 1. - .16 * tucked - .2 * wet.x * (1. - onFlap) - .08 * wet.y;
  // Wax: a wide soft light, and the cut edge of the fold only just takes it.
  float window = exp(-pow((q.x + q.z * .55) / (q.z * .5), 2.)) * smoothstep(.1, .8, q.y / q.w);
  c += (1. - c) * (.07 * window + .13 * smoothstep(1.8, .2, abs(flap - .9)) * onFlap + .03 * onFlap);
  c += (1. - c) * (wet.x * (.1 * shine(n, vec3(-.3, -.5, .8), .2) + .05) + wet.y * max(dot(-to / max(reach, 1.), vec2(-.55, -.83)), 0.) * .3);
  // Down the side it is bare butter, with light coming through.
  vec3 bare = butter * mix(1., .8, clamp(-inset / max(wall, .5), 0., 1.));
  c = mix(bare, c, isFace);
  return over(vec4(c, 1.) * edge(d), over(shadow(p, vec2(.3, .8), .8, 0., .16), shadow(p, vec2(.8, 2.2), 2.4, 0., .12)));
}
vec4 picture(vec2 p) {
  if (isBar()) return wrapped(p);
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
#define OWN_WASH
/** The fill under a line is a slab in the bars' waxed paper, printed thinner the further it is from the line, with the butter showing along the foot of it. It melts under a pointer. */
vec4 wash(vec2 p) {
  float d = away(p), by = fallen(p), on = felt(p);
  vec2 to = p - u_pointer;
  float reach = length(to), broad = valueNoise(vec2(v_scene.x * .014 + v_scene.y * .02, 3.)), foot = u_half.y - REACH - p.y - 3.4;
  vec2 wet = melted(to, on) * smoothstep(0., 1., foot), slope = pleats(to, reach, u_tap);
  // Thin print is paler, not yellower: wax lies between it and the butter.
  vec3 paper = mix(vec3(1., .99, .93), vec3(.3, .22, .11), u_dark);
  vec3 c = mix(paper, u_ink.rgb, mix(.3, .42, u_dark) + .4 * exp(-max(by - 5., 0.) / 26.) + .07 * (broad - .5) + .16 * wet.x);
  c *= 1. - .1 * wet.x - .1 * wet.y;
  c *= 1. + .5 * lit(normalize(vec3(slope, 1.)));
  c += (1. - c) * mix(.2, .06, u_dark) * (smoothstep(.45, .7, broad) - smoothstep(.7, .72, broad) * .6);
  c += (1. - c) * wet.y * max(dot(-to / max(reach, 1.), vec2(-.55, -.83)), 0.) * .4;
  c = mix(churned() * mix(.84, 1., clamp(foot / 3.4 + 1., 0., 1.)), c, smoothstep(-.4, 1.8, foot));
  return dense(over(vec4(c, 1.) * edge(d), shadow(p, vec2(.4, 1.2), 1.8, 0., .14)));
}
`;
