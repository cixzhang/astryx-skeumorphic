/** Drawn in vapour: its edge is loose and spills a little, light falls on it from above, and a thin mist drifts inside. */
export const VAPOUR = /* glsl */ `
vec4 icon(vec2 p) {
  // Two sizes of puff push the edge about, by less than would bend the picture.
  vec2 q = v_scene * .16 + vec2(-u_time * .05, 0.);
  vec2 blown = vec2(valueNoise(q), valueNoise(q + 31.)) - .5 + .5 * (vec2(valueNoise(q * 2.7 + 9.), valueNoise(q * 2.7 + 57.)) - .5);
  vec2 at = p + blown * .034 * u_size;
  vec3 c = paint(at);
  float d = away(at);
  float isPale = smoothstep(.45, .75, light(u_ink.rgb));
  float thick = u_size * .037;
  // Soft from inside the line to a little past it.
  float a = smoothstep(.55, -.75, d);
  float lit = dot(outward(at), normalize(vec2(-.35, -.94)));
  vec3 ink = u_ink.rgb;
  // Dark cloud pales on its upper side. White cloud has its shade below.
  float side = smoothstep(-thick * 1.6, .2, d);
  vec3 body = mix(mix(ink, mix(ink, u_under.rgb, .34), side * max(lit, 0.)), ink * (1. - .20 * side * max(-lit, 0.)), isPale);
  body *= .96 + .10 * valueNoise(q * 1.7 + 4.);
  vec4 line = vec4(body, 1.) * a;
  // The mist inside comes and goes.
  vec4 flat_ = flatIcon(c);
  float inside = clamp(c.y, 0., 1.);
  vec4 mist = vec4(ink, 1.) * max(flat_.a - c.x, 0.) * mix(.35, 1.25, valueNoise(q * 1.3 + vec2(u_time * .07, 0.)));
  float reach = max(d, 0.) / u_size;
  vec4 spill = vec4(ink, 1.) * exp(-reach * 26.) * mix(.16, .26, isPale) * smoothstep(.13, .05, reach);
  return over(line, over(mist, spill * (1. - inside)));
}
`;
