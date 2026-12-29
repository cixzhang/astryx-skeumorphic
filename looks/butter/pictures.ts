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
#define WRAP_KIND 1
/** One low, broad fold in the paper: how it slopes, along a line through \`at\`. */
vec2 lowFold(vec2 p, vec2 at, float angle, float wide, float seed) {
  vec2 across = vec2(-sin(angle), cos(angle));
  float x = dot(p - at, across) + (valueNoise(p * .035 + angle + seed) - .5) * 5., far = dot(p - at, vec2(across.y, -across.x)) / 34.;
  return -across * (x / wide) * exp(-x * x / (wide * wide)) * exp(-far * far);
}
/** A bar is a stick wrapped as a button is: waxed paper that lies on it in soft patches and is milky between them, folded over at both ends. It melts under a pointer, and lies flatter when pressed. */
vec4 wrapped(vec2 p) {
  float on = felt(p), wall = min(3. - 1.8 * u_tap, u_half.y * .3), d = away(p), wide = min(u_half.x, u_half.y);
  // The face stands above its side, all of it inside the bar.
  vec2 half_ = u_half - vec2(0., wall * .5), at = p + vec2(0., wall * .5);
  vec4 radii = max(u_radii, vec4(min(5., wide * .5)));
  float face = roundedBox(at, half_, radii), inset = -face, id = hash(floor(v_scene - p)) * 40.;
  d = max(d, roundedBox(p, u_half, radii));
  // Along the stick, and across it.
  vec4 q = u_chart > 1.5 ? vec4(at.y, at.x + half_.x, half_.y, 2. * half_.x) : vec4(at.x, half_.y - at.y, half_.x, 2. * half_.y);
  vec2 lie = vec2(q.y - q.w * .5, q.x), to = p - u_pointer;
  float reach = length(to), isFace = smoothstep(.4, -.4, face * u_dpr);
  float isTop = step(q.w, 2. * q.y), end = mix(q.y, q.w - q.y, isTop), side = isTop * 2. - 1., across = q.x / q.z;
  float ends = min(10., q.w * .2), r1 = hash(vec2(id, side + 3.)), r2 = hash(vec2(id + 9., side + 3.));
  float cut = ends + mix(-1., .6, r2) + q.x * side * mix(.03, .09, r1) - 1.9 * across * across + sin(across * 2.6 + r2 * 6.) * .45, flap = cut - end;
  float onFlap = smoothstep(-.6, .6, flap) * isFace, tucked = exp(-max(-flap, 0.) / 2.1) * (1. - onFlap) * isFace;
  float corner = step(0., side * q.x), tuck = (q.z - abs(q.x) + end * .9 - 14.) * .74, inTuck = smoothstep(2.2, -2.2, tuck) * corner * onFlap;
  vec2 wet = melted(to, on) * isFace;
  // Its folds, and the give of the sheet.
  float r3 = hash(vec2(id, 21.)), r4 = hash(vec2(id, 34.)), r5 = hash(vec2(id, 55.));
  vec2 slope = lowFold(lie, vec2(-q.w * .5 * mix(.3, .8, r3), -q.z * .75), mix(.10, .38, r4), 6.5, id) + lowFold(lie, vec2(q.w * .5 * mix(.3, .8, r4), q.z * .72), mix(.06, .34, r5), 7.5, id) + lowFold(lie, vec2(q.w * .5 * (r5 - .5), q.z * (r3 > .5 ? .9 : -.9)), -mix(.08, .26, r3), 5.5, id) * .7;
  slope = (u_chart > 1.5 ? slope : slope.yx * vec2(1., -1.)) * .5 * (1. - .5 * onFlap);
  const vec2 e = vec2(1.5, 0.);
  vec2 g = p + id * 13.7;
  slope += vec2(valueNoise((g - e.xy) * .1) - valueNoise((g + e.xy) * .1), valueNoise((g - e.yx) * .1) - valueNoise((g + e.yx) * .1)) * .18 * (1. - .7 * onFlap);
  slope += pleats(to, reach, u_tap) - to * .05 * exp(-reach * reach / 230.) * u_tap;
  // Where paper touches, what is under it shows. Where it does not, it is milky.
  vec2 bent = mat2(.88, .47, -.47, .88) * g + (vec2(valueNoise(g * .06 + 3.), valueNoise(g * .06 + 57.)) - .5) * 22.;
  float touch = mix(.25, .95, smoothstep(.22, .74, valueNoise(bent * vec2(.034, .055)) * .66 + valueNoise(bent * .11 + 31.) * .34)) * smoothstep(0., 5., inset);
  float milk = mix(mix(.86, .3, touch), .06, wet.x * .85);
  milk = mix(milk, 1. - inTuck * .1, onFlap * (1. - .35 * wet.x));
  float t = clamp(1. - inset / 4.6, 0., 1.), roll = t * t * (1.6 - .6 * t) * .66 * (1. - .4 * u_tap);
  vec2 out_ = vec2(roundedBox(at + e.xy, half_, radii) - roundedBox(at - e.xy, half_, radii), roundedBox(at + e.yx, half_, radii) - roundedBox(at - e.yx, half_, radii)) / 3.;
  vec3 n = normalize(vec3(out_ * sin(roll) + slope * (1. - .45 * wet.x), cos(roll)));
  vec3 cream = vec3(1., .995, .97), butter = churned(), c, bare;
#if WRAP_KIND == 0
  // A: printed all over, as the main button is.
  float print = smoothstep(.2, 4.5, inset) * (1. - .22 * onFlap);
  c = mix(mix(butter, cream, .5 * milk), u_ink.rgb, print);
  bare = butter;
#elif WRAP_KIND == 1
  // B: the stick is the colour, seen through plain waxed paper.
  c = mix(u_ink.rgb, mix(u_ink.rgb, cream, mix(.62, .45, u_dark)), mix(.3 + .22 * milk, 1., onFlap));
  bare = u_ink.rgb * .78;
#else
  // C: butter in plain waxed paper, with a wide printed band round it.
  c = mix(butter, mix(butter, cream, mix(.62, .3, u_dark)), milk * (1. - .25 * onFlap));
  float band = smoothstep(-.7, .7, min(end - cut - 2., q.w - 1.)) * smoothstep(.2, 1.6, inset);
  c = mix(c, u_ink.rgb * mix(vec3(1.), c, .12), band * (.93 + .05 * touch));
  bare = butter * .92;
#endif
  c *= 1. + .55 * lit(n);
  c *= 1. - .2 * tucked - .08 * inTuck - .12 * wet.x * (1. - onFlap) - .08 * wet.y;
  float window = exp(-pow((dot(at, vec2(.55, .84)) / q.z + .5) / .8, 2.));
  c += (1. - c) * (.06 * window + .16 * smoothstep(1.8, .2, abs(flap - .9)) * onFlap + .12 * shine(n, vec3(-.3, -.46, 1.), .05));
  c += (1. - c) * (wet.x * (.1 * shine(n, vec3(-.3, -.5, .8), .2) + .05) + wet.y * max(dot(-to / max(reach, 1.), vec2(-.55, -.83)), 0.) * .3);
  bare *= mix(1., .82, clamp(-inset / max(wall, .5), 0., 1.));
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
