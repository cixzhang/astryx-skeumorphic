/** Cobalt under the glaze: it pools at the end of a stroke and creeps a little. White ones let light through. */
export const COBALT = /* glsl */ `
vec4 icon(vec2 p) {
  vec3 c = paint(p + .35 * (vec2(valueNoise(v_scene * .9), valueNoise(v_scene * .9 + 31.)) - .5));
  float isPale = smoothstep(.45, .75, light(u_ink.rgb));
  float d = away(p);
  vec4 ink = flatIcon(c);
  float pool = valueNoise(v_scene * .55 + 7.);
  // Thin in the middle of a stroke, where the brush ran quick, and dark along its edge.
  vec3 thin = mix(u_ink.rgb, u_ink.rgb * 1.3 + .07, smoothstep(-.3, -1.6, d) * (.55 + .3 * pool));
  ink.rgb = mix(ink.rgb, thin * c.x, 1. - isPale);
  ink.rgb *= 1. - .22 * smoothstep(-.9, -.1, d) * (1. - isPale);
  float creep = exp(-max(d, 0.) * 1.5) * .3 * smoothstep(.3, .12, d / u_size);
  vec4 bleed = vec4(mix(u_ink.rgb, vec3(.3, .45, .75), .35), 1.) * creep * (1. - isPale);
  vec4 halo = vec4(u_ink.rgb, 0.) * creep * 1.1 * isPale;
  // The glaze lies over it all, and a window shows in it as the page goes by.
  float t = (v_scene.y + u_windowTop) / u_windowHeight * 2.4 + (v_scene.x + u_windowLeft) / 420.;
  float shine = pow(.5 + .5 * cos(6.28318 * t), 14.) * .22 * c.x * (1. - isPale) * smoothstep(-.4, -1.4, d);
  ink.rgb += (1. - ink.rgb) * shine;
  return over(ink, bleed + halo);
}
`;
