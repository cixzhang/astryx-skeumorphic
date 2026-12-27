/** Burnt in, like the word on a slice of toast: black in the middle, caramel at the rim, browned all round. Pale ones are piped icing. */
export const BURNT = /* glsl */ `
vec4 icon(vec2 p) {
  vec3 c = paint(p);
  float isPale = smoothstep(.45, .75, light(u_ink.rgb));
  float d = away(p);
  float facing = dot(outward(p), normalize(vec2(-.6, -.8)));
  vec4 mark = flatIcon(c);
  // Bread takes the heat. Plaster and trays only colour a little.
  float isBread = smoothstep(.1, .3, max(u_under.r, max(u_under.g, u_under.b)) - min(u_under.r, min(u_under.g, u_under.b)));
  float grain = valueNoise(v_scene * 1.3) - .5;
  // What is caramel already, as a caution sign is, does not turn black.
  float char_ = .34 * smoothstep(.68, .5, max(u_ink.r, max(u_ink.g, u_ink.b)));
  vec3 burnt = mark.rgb * (1. - char_ * smoothstep(-.2, -1., d) + .2 * grain * isBread);
  burnt += c.x * vec3(.34, .16, .03) * smoothstep(-.75, .05, d) * mix(.55, .8, isBread);
  // Icing stands up, and catches the light along one side.
  vec3 icing = mark.rgb * (1. - .24 * smoothstep(-1.2, .1, d) * max(-facing, 0.)) + c.x * .3 * smoothstep(-1., 0., d) * max(facing, 0.) * (1. - u_ink.rgb);
  mark.rgb = mix(burnt, icing, isPale);
  float reach = max(d, 0.);
  float brown = (.44 * exp(-reach * 1.25) + .16 * exp(-reach * .45)) * mix(.42, 1., isBread) * smoothstep(.32, .16, d / u_size) * (1. - isPale);
  // The far lip of the hollow, as under the words.
  float lip = laid(p, vec2(.2, 1.), .35) * (1. - c.z) * .5 * (1. - isPale) * mix(1., .55, u_dark);
  vec4 crust = over(vec4(1., .945, .81, 1.) * lip, vec4(vec3(.66, .38, .12) * brown, brown));
  vec4 shadow = vec4(vec3(.12, .05, 0.), 1.) * laid(p, vec2(.4, 1.), .9) * .5 * isPale;
  return over(mark, crust + shadow);
}
`;
