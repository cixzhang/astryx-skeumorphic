/** A bent glass tube: white-hot along its middle, and lighting the panel round it. On a lit cap it is print. */
export const TUBE = /* glsl */ `
vec4 icon(vec2 p) {
  vec3 c = paint(p);
  float isLit = smoothstep(.25, .5, light(u_ink.rgb));
  vec4 tube = flatIcon(c);
  float d = away(p);
  float core = smoothstep(-.1, -.85, d) * c.x;
  tube.rgb = mix(tube.rgb, mix(u_ink.rgb, vec3(1.), .72) * c.x, core * isLit * .85);
  float out_ = max(d, 0.);
  float glow = (.5 * exp(-out_ * 1.) + .3 * exp(-out_ * .36)) * smoothstep(.32, .18, out_ / u_size) * isLit;
  glow *= 1. + .5 * u_hover;
  // Light adds to what is there and covers nothing.
  return tube + vec4(u_ink.rgb * glow * (1. - c.z), 0.);
}
`;
