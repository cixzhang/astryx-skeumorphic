/** A pat of coloured butter: soft shoulders, strokes of the knife, and light getting through where it is thin. A tile is wrapped, with the waxed paper folded in at both ends. A round one is not. */
export const MARGARINE = /* glsl */ `
float grain(vec2 p) { return valueNoise(p + v_scene - v_local); }
/** One low fold in the paper: how its two sides slope. */
vec2 fold(vec2 p, vec2 at, float angle, float wide) {
  vec2 across = vec2(-sin(angle), cos(angle));
  float x = dot(p - at, across) + (grain(p * .035) - .5) * 5., far = dot(p - at, vec2(across.y, -across.x)) / 34.;
  return -across * (x / wide) * exp(-x * x / (wide * wide) - far * far);
}
/** A bar is a stick wrapped as the buttons are, in waxed paper folded in at both ends. The butter melts through it under a pointer, and it gives when pressed. */
vec4 wrapped(vec2 p) {
  vec4 q = upright(p);
  vec2 to = p - u_pointer;
  float on = felt(p), reach = length(to), r = min(5., min(u_half.x, u_half.y)), d = away(p);
  float end = min(q.y, q.w - q.y), side = q.y * 2. > q.w ? 1. : -1., ends = min(9., q.w * .24), across = q.x / q.z;
  float seed = hash(vec2(floor(v_scene - v_local)) + side), flap = ends - 1.9 * across * across + q.x * side * mix(.04, .1, seed) - end;
  float onFlap = smoothstep(-.6, .6, flap), tucked = exp(-max(-flap, 0.) / 2.1) * (1. - onFlap);
  // Soft folds, and the give of the sheet itself.
  vec2 slope = fold(p, u_half * vec2(-.5, -.55), .3, 7.) + fold(p, u_half * vec2(.4, .5), .22, 8.) + fold(p, u_half * vec2(.1, -.05), -.25, 6.) * .8;
  vec2 e = vec2(1.5, 0.);
  slope += vec2(grain((p - e.xy) * .1) - grain((p + e.xy) * .1), grain((p - e.yx) * .1) - grain((p + e.yx) * .1)) * .5;
  slope *= .5 * (1. - .6 * onFlap);
  // Pressed, it gathers in pleats round the finger.
  float turn = atan(to.y, to.x) * 1.7507, saw = fract(turn + sin(turn * 1.14) * .45), ring = smoothstep(6., 14., reach) * exp(-max(reach - 14., 0.) / 11.) * u_tap;
  slope += vec2(-to.y, to.x) / max(reach, 1.) * (saw < .3 ? .46 : -.16) * ring - to * .05 * exp(-reach * reach / 230.) * u_tap;
  // Where the butter lies against it the paper is clear, and where it melts, wet.
  vec2 bent = mat2(.88, .47, -.47, .88) * p;
  float touch = smoothstep(.22, .74, grain(bent * vec2(.02, .034)) * .8 + grain(bent * .07 + 31.) * .2) * smoothstep(0., 5., -d);
  float line = (10. + 8. * on + 16. * u_tap) * (1. + (valueNoise(normalize(to + .001) * 1.7 + 20.) - .5) * .34) - length(to * vec2(.86, 1.1));
  float wet = smoothstep(-1.2, 1.2, line) * on, brim = exp(-abs(line - .6) / .9) * on;
  float milk = mix(mix(mix(.27, .13, touch), 0., wet), .46, onFlap * (1. - .5 * wet));
  vec3 n = pillow(p, r).xyz;
  n = normalize(vec3(n.xy * .8 + slope * (1. - .45 * wet), max(n.z, .3)));
  vec3 c = mix(u_ink.rgb, mix(vec3(1., .985, .94), vec3(.95, .86, .66), u_dark), milk * mix(1., .7, u_dark));
  c = mix(c, u_ink.rgb * .82, max(wet * .4, brim * .5));
  c *= 1. + .55 * lit(n);
  c *= 1. - .24 * tucked;
  // Wax is soft and wide in the light, and butter that has run is wet.
  c += (1. - c) * (shine(n, vec3(-.45, -.68, .7), .3) * .1 + smoothstep(1.8, .2, abs(flap - .9)) * .16 * onFlap);
  c += (1. - c) * wet * (shine(n, vec3(-.3, -.5, .8), .14) * .3 + brim * max(dot(-to / max(reach, 1.), vec2(-.55, -.83)), 0.) * .5);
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
`;
