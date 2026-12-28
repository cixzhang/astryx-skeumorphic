/** Dyed mist: dense enough to read, with an edge that drifts off into the air. In a chart it is lit from behind by the pointer, and flashes when pressed. */
export const DYED = /* glsl */ `
vec4 picture(vec2 p) {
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
`;
