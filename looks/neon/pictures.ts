/** A line is a glowing tube. An area is a pane of coloured glass, brightest along its edge, and one that says something has a lamp behind it. */
export const PANEL = /* glsl */ `
vec4 picture(vec2 p) {
  float d = away(p);
  float isPane = smoothstep(3., 6., u_thick) * u_isArea;
  vec3 deep = u_ink.rgb * u_ink.rgb;
  // The more white there is in a colour, the less it can be a light of its own.
  float pale = min(u_ink.r, min(u_ink.g, u_ink.b));
  // On something pale it would burn out, so there it is only coloured glass.
  float isUnlit = smoothstep(.45, .7, light(u_under.rgb));
  vec3 tube = mix(u_ink.rgb, vec3(1.), mix(.7, .12, isUnlit) * smoothstep(0., -min(u_thick, 2.), d));
  float line = .94 + .06 * step(1., mod(v_scene.y, 3.));
  vec3 pane = mix(u_ink.rgb, deep, .3 * (1. - u_isSignal) * smoothstep(-1., -14., d)) * line * mix(mix(.9, .74, pale), 1., u_isSignal);
  pane += (vec3(1.) - pane) * .12 * u_isSignal * smoothstep(0., -min(u_thick, 40.), d);
  pane += (vec3(1.) - pane) * .16 * exp(d * .9);
  vec3 c = mix(tube, pane, isPane);
  float o = max(d, 0.);
  float glow = (.5 * exp(-o * .9) + .24 * exp(-o * .3)) * smoothstep(15., 8., o) * mix(1., mix(.45, 1.3, u_isSignal), isPane) * (1. - isUnlit);
  float a = edge(d);
  return vec4(c * a, a) + vec4(deep * glow * (1. - a), 0.);
}
`;
