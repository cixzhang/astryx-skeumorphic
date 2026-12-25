/**
 * The one light everything on the page agrees about.
 *
 * By day it is a window up and to the left: parallel, broad and soft. In the
 * evening it is a warm lamp above the page, so light pools under it, falls off
 * to the edges, and every shadow points away from it.
 */
export const LIGHT = /* glsl */ `
uniform float u_sceneWidth;

vec2 lampAt() { return vec2(u_sceneWidth * .4, -260.); }

/** Which way shadows fall, about one unit long. */
vec2 away(vec2 scene, float dark) {
  vec2 from = scene - lampAt();
  return mix(vec2(.42, .9), from / (length(from) + 120.), dark);
}
/** What the light does to a colour lying flat at this place. */
vec3 daylight(vec2 scene, float dark) {
  float across = scene.x / max(u_sceneWidth, 900.);
  float down = 1. - exp(-max(scene.y, 0.) / 900.);
  float fall = smoothstep(0., 1.3, across * .75 + down * .6);
  vec3 day = mix(vec3(1.004, 1.003, 1.001), vec3(.989, .987, .983), fall);
  float r = length((scene - lampAt()) / vec2(1.25, 1.));
  float pool = exp(-r * r / (820. * 820.));
  vec3 evening = mix(vec3(.80, .78, .77), vec3(1.3, 1.23, 1.12), pool);
  return mix(day, evening, dark);
}
/** Half a level of noise, so long soft gradients do not show as bands. */
float dither(vec2 scene) {
  vec2 p = floor(scene * 2.);
  return (hash(p) + hash(p + 71.3) - 1.) / 255.;
}
/** Lays a flat colour over premultiplied paint. */
vec4 lay(vec4 under, vec3 ink, float alpha) {
  return vec4(ink, 1.) * alpha + under * (1. - alpha);
}
const vec3 UMBER = vec3(.27, .19, .125);
`;
