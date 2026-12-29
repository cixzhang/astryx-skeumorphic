/** Gilded in passing: leaf is laid on each letter, catches the light, and wears back to ink. */
export const GILDED = /* glsl */ `
vec4 inscribed(vec2 p) {
  float is = smoothstep(-1., 1., under(p)), age = since(p) + (valueNoise(p * .4) - .5) * 9., leaf = is * u_moved * smoothstep(0., 9., age) * smoothstep(86., 40., age);
  vec4 w = written(p);
  float up = word(p + vec2(.45, .7)).a - word(p - vec2(.45, .7)).a;
  float glint = exp(-pow((age - 22. - (p.y - u_piece.y) * .5) / 9., 2.));
  vec3 gold = mix(vec3(.62, .40, .10), vec3(.93, .72, .32), clamp(.5 + .6 * up + .3 * valueNoise(p * .3), 0., 1.));
  gold = mix(gold, vec3(1., .96, .8), glint * .85);
  // A few flakes fall wide of the letter.
  vec2 cell = floor(p / 3.);
  float flake = step(.9, hash(cell)) * smoothstep(1.3, .5, length(fract(p / 3.) * 3. - 1.5)) * near(p, 7.) * 3. * leaf * glint;
  return over(vec4(mix(w.rgb, gold * w.a, leaf), w.a), vec4(vec3(1., .82, .42), 1.) * min(flake, .9));
}
`;
