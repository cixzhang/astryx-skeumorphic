/** The toaster passing over: each letter glows as the heat reaches it, then chars, and scorches the crumb round it. */
export const SCORCHED = /* glsl */ `
vec4 inscribed(vec2 p) {
  float is = smoothstep(-1., 1., under(p)), age = since(p) + (valueNoise(p * .3) - .5) * 8.;
  float cooked = mix(1., smoothstep(8., 46., age), u_moved), ember = u_moved * is * exp(-pow((age - 18.) / 13., 2.));
  float halo = near(p, 5.);
  vec4 w = written(p);
  vec3 crust = mix(vec3(.80, .50, .20), u_chosen, cooked);
  vec3 c = mix(u_plain, mix(crust, vec3(1., .42, .08), ember * .9), is);
  vec4 scorch = vec4(mix(vec3(.62, .31, .09), vec3(1., .5, .12), ember), 1.) * min(halo * is * (.5 * cooked + 1.5 * ember), .9);
  return over(vec4(c, 1.) * w.a, scorch);
}
`;
