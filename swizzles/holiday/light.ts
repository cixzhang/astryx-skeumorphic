/**
 * The one light everything here agrees about, worked out in linear colour.
 *
 * By day it is a bright, snowy morning: a wide soft window up and to the left,
 * and blue sky in every shade. At night it is a room lit by warm string lights
 * above the page, falling off towards its foot.
 */
export const LIGHT = /* glsl */ `
uniform float u_night;
uniform float u_sceneWidth;

/** Towards the light. x right, y down the page, z towards the reader. */
const vec3 TO_LIGHT = vec3(-.42, -.62, .66);
/** Which way shadows fall across the page. */
const vec2 FALL = vec2(.44, .9);

/** The light on something lying flat at this place. */
vec3 lightAt(vec2 scene) {
  float across = clamp(scene.x / max(u_sceneWidth, 700.), 0., 1.);
  vec3 day = mix(vec3(1.015, 1.01, 1.), vec3(.955, .965, .98), smoothstep(0., 1.4, across * .8 + scene.y / 2600.));
  float r = length((scene - vec2(u_sceneWidth * .42, -120.)) / vec2(1.3, 1.));
  vec3 evening = mix(vec3(.74, .76, .8), vec3(1.34, 1.24, 1.08), exp(-r * r / (760. * 760.)));
  return mix(day, evening, u_night);
}
/** The colour a shadow goes to: blue sky by day, a dim warm room by night. */
vec3 shadeInk() { return mix(vec3(.085, .135, .22), vec3(.004, .006, .005), u_night); }

/** Half a level of noise, so long soft gradients do not show as bands. */
float dither(vec2 scene) {
  vec2 p = floor(scene * 2.);
  return (hash(p) + hash(p + 71.3) - 1.) / 255.;
}
/** Lays a flat linear colour over premultiplied sRGB paint. */
vec4 lay(vec4 under, vec3 ink, float alpha) {
  return vec4(toSrgb(ink), 1.) * alpha + under * (1. - alpha);
}
float luma(vec3 c) { return dot(c, vec3(.2126, .7152, .0722)); }
`;

/**
 * Satin: threads run along the ribbon, so light smears across it in soft bands
 * wherever it bends. \`along\` is CSS pixels down its length; \`across\` runs from
 * -1 to 1 over its width; \`tilt\` turns the surface towards or from the light.
 */
export const SATIN = /* glsl */ `
vec3 satin(vec3 dye, float along, float across, float width, float tilt, float seed) {
  // Drawn tight, it only sways: long soft bands, lying a little askew.
  float at = along + across * width * .5;
  float a = tilt
    + .4 * (valueNoise(vec2(at * .0125 + seed, seed * 3.1)) - .5)
    + .1 * (valueNoise(vec2(at * .034 + seed * 1.7, 4.)) - .5)
    + across * across * across * .2;
  float body = .6 + .42 * cos(a * 1.9 + .5) - .14 * across * across;
  float soft = exp(-pow((a - .1) / .26, 2.));
  float tight = exp(-pow((a - .07 + across * .06) / .1, 2.));
  float thread = valueNoise(vec2(across * width * 2.1, along * .02)) - .5;
  vec3 c = dye * body * (1. + thread * .07);
  c += (dye * 1.15 + .02) * soft * .4 * (1. + thread * .2);
  c += (dye * .5 + .12) * tight * .2 * (1. + thread * .4);
  // The woven edge: a fine cord, and the groove it leaves beside it.
  float rim = (1. - abs(across)) * width;
  c *= 1. - .2 * exp(-pow((rim - 2.1) / .55, 2.));
  c *= 1. + .14 * exp(-pow((rim - 1.) / .55, 2.));
  c *= mix(.74, 1., smoothstep(0., .8, rim));
  return c;
}
`;
