/** Dyed mist: dense enough to read, with an edge that drifts off into the air. In a chart it is lit from behind by the pointer, and flashes when pressed. */
export const DYED = /* glsl */ `
/** A bar is vapour rising: thin fog at its foot, in layers that drift at their own pace, each thicker than the one below, until it condenses into cloud at the top. It gathers under a pointer, and lights up when pressed. */
vec4 rising(vec2 p) {
  vec4 q = upright(p);
  float x = u_chart > 1.5 ? v_scene.y : v_scene.x, on = felt(p), lip = q.w - q.y, thick = .5 + .12 * on, crest = 0., under = 0.;
  for (int i = 1; i < 5; i++) {
    float n = float(i), way = mod(n, 2.) * 2. - 1.;
    float wave = valueNoise(vec2(x * .035 + way * u_time * .09 + n * 7., n * 3.)) * .7 + valueNoise(vec2(x * .1 - way * u_time * .12, n * 5.)) * .3 - .5;
    // They lie closer together the higher they are.
    float at = q.w * (1. - pow(1. - n / 5., 1.35)) + wave * min(16., q.w * .28), above = q.y - at;
    thick += .115 * smoothstep(-4., 3., above);
    crest += exp(-max(above, 0.) / 5.) * smoothstep(-3., 1., above) * (.35 + .1 * n);
    under += exp(-max(-above, 0.) / 7.) * step(above, 0.) * .5;
  }
  float a = valueNoise(v_scene * .11 + vec2(u_time * .1, 0.)), b = valueNoise(v_scene * .31 - vec2(u_time * .1, 0.)), high = clamp(q.y / q.w, 0., 1.), d = away(p);
  // A slender or a pale bar would be lost in the light, so it lets in only as much as it can bear.
  float slim = min(u_half.x, u_half.y), bears = smoothstep(1., 7., slim) * mix(1. - .8 * smoothstep(.6, .85, dot(u_ink.rgb, vec3(.3, .59, .11))), 1., u_dark);
  thick = mix(1., thick, bears);
  vec3 c = mix(u_ink.rgb, vec3(1.), bears * min(crest * mix(.3, .2, u_dark) * (.6 + .7 * a), .5)) * (1. - .1 * min(under, 1.));
  c = mix(c, vec3(1., .985, .96), bears * .4 * exp(-lip / 4.5) * (.7 + .5 * a));
  vec2 from = (p - u_pointer) / 40.;
  c += (mix(u_ink.rgb, vec3(1., .98, .95), .7) - c) * on * (.36 * exp(-dot(from, from)) + .4 * u_tap * (.5 + .5 * a));
  // Fog has no edge. Cloud has a soft one, heaped.
  float soft = min(mix(3.2, .9, smoothstep(.25, .9, high)), .4 + slim * .4), body = smoothstep(soft, -soft, d + soft * .6 * (1. - high)) * min(thick, 1.);
  float mist = smoothstep(3.4, -2., d - (a * 3.6 + b * 1.8)) * mix(.22, .5, high);
  return over(vec4(c, 1.) * body, vec4(mix(u_ink.rgb, vec3(1.), mix(.5, .15, u_dark)), 1.) * mist);
}
/** A point on a line is a small cloud, white on top and in its own colour below. */
vec4 puff(vec2 p) {
  float size = min(u_half.x, u_half.y), on = felt(p), slow = u_time * .15;
  float lumps = valueNoise(v_scene * .28 + slow) * .65 + valueNoise(v_scene * .6 - slow) * .35, d = length(p * vec2(.92, 1.06)) - size - 1. - on + lumps * 3.4;
  vec2 q = p / size;
  float top = clamp(.45 - dot(q, vec2(.35, .6)) + (lumps - .5) * .9, 0., 1.);
  vec3 c = mix(u_ink.rgb, vec3(1., .99, .97), top * mix(.75, .6, u_dark) + .2 * on + .3 * u_tap);
  return over(vec4(c, 1.) * smoothstep(1.1, -1.1, d), vec4(mix(u_ink.rgb, vec3(1.), .3), 1.) * smoothstep(5., -2., d) * .4);
}
vec4 picture(vec2 p) {
  if (isBar()) return rising(p);
  if (isPoint()) return puff(p);
  float slow = u_time * .1;
  float a = valueNoise(v_scene * .11 + vec2(slow, 0.)), b = valueNoise(v_scene * .31 - vec2(slow, 0.));
  float d = away(p);
  float core = smoothstep(.9, -.9, d);
  float puff = d - (a * 3.2 + b * 1.5) * mix(1., .6, u_isArea);
  float mist = smoothstep(2.8, -2., puff) * .5;
  float inside = smoothstep(0., -9., d);
  vec3 c = mix(u_ink.rgb, vec3(1.), (valueNoise(v_scene * .035 + slow * .4) * .85 + a * .15) * .14 * inside + .05 * (1. - inside));
  vec2 from = (p - u_pointer) / 40.;
  c += (mix(u_ink.rgb, vec3(1., .98, .95), .7) - c) * felt(p) * inside * (.42 * exp(-dot(from, from)) * (.85 + .3 * a) + .4 * u_tap * (.5 + .5 * a));
  return over(vec4(c, 1.) * core, vec4(mix(u_ink.rgb, vec3(1.), mix(.45, .15, u_dark)), 1.) * mist);
}
#define OWN_WASH
/** The fill under a line is the same rising air as the bars: thin fog low down, thicker layer on layer, and cloud along the line. It gathers round a pointer. */
vec4 wash(vec2 p) {
  float by = fallen(p), on = felt(p), foot = max(u_half.y - REACH - p.y, 0.), low = foot / max(by + foot, 1.), thick = .16 + .1 * on, crest = 0.;
  float a = valueNoise(v_scene * .11 + vec2(u_time * .1, 0.)), b = valueNoise(v_scene * .31 - vec2(u_time * .1, 0.));
  for (int i = 1; i < 5; i++) {
    float n = float(i), way = mod(n, 2.) * 2. - 1.;
    float wave = valueNoise(vec2(v_scene.x * .017 + way * u_time * .06 + n * 7., n * 3.)) * .7 + valueNoise(vec2(v_scene.x * .06 - way * u_time * .08, n * 5.)) * .3 - .5;
    float above = (low - 1. + pow(1. - n / 5., 1.35)) * (by + foot) + wave * 20.;
    thick += .15 * smoothstep(-7., 4., above);
    crest += exp(-max(above, 0.) / 8.) * smoothstep(-4., 1., above) * (.3 + .1 * n);
  }
  thick += .22 * exp(-by / 9.);
  vec3 c = mix(u_ink.rgb, vec3(1.), min(crest * mix(.42, .22, u_dark) * (.6 + .7 * a) + .2 * exp(-by / 7.), .7));
  vec2 from = (p - u_pointer) / 46.;
  c += (vec3(1., .98, .95) - c) * u_touch * (.4 * exp(-dot(from, from)) + .3 * u_tap);
  float d = away(p);
  return dense(vec4(c, 1.) * min(thick, .96) * smoothstep(1.5, -3., d + (a - .5) * 3. + (b - .5) * 1.5));
}
`;
