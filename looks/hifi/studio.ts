/**
 * The studio the panel is photographed in: a large softbox above and to the
 * left, a weaker strip to the right, and a dark floor below.
 *
 * Slopes are how far a surface leans from facing us, as (x, y) rise over run,
 * pointing the way it leans. Light is worked out in linear colour.
 */
export const STUDIO = /* glsl */ `
uniform vec2 u_eye;     // where the camera is, in scene pixels
uniform float u_reach;  // how far away it stands
uniform sampler2D u_grain;

/**
 * How strongly one light shows in metal brushed from side to side (Ward, 1992).
 * The scratches scatter light up and down, not along themselves, so the light
 * shows as a tall soft column. The narrow half vector runs across the grain.
 */
float column(vec2 p, vec2 slope, vec2 lamp, float width) {
  vec2 h = (lamp + 2. * (u_eye - p)) / (2. * u_reach) - slope;
  return exp(-h.x * h.x / (width * width) - h.y * h.y / 1.1);
}
/** Everything the brushed face reflects here, about 0 to 1. */
float sweep(vec2 p, vec2 slope) {
  vec2 key = vec2(-.42, -.5) * u_reach;
  float s = .56 * column(p, slope, key, .3) + .3 * column(p, slope, key, .1);
  return s + .44 * column(p, slope, vec2(.95, -.3) * u_reach, .17);
}
/** The scratches themselves: -1 to 1, one device pixel tall. */
float grainAt(vec2 p, float dpr) {
  return texture(u_grain, p * dpr / vec2(1536., 512.)).r * 2. - 1.;
}
/** 1 for a dark dye. Its clear skin reflects whatever the colour under it does. */
float gloss(vec3 dye) { return smoothstep(.3, .03, dot(dye, vec3(.3, .6, .1))); }
/** Brushed aluminium. \`grain\` leans each scratch a little, so it only shows
 * where the reflection is changing, as it does on the real thing. */
vec3 brushed(vec3 dye, vec2 p, vec2 slope, float grain, float dark) {
  float s = sweep(p, slope + vec2(grain * .022, 0.));
  vec3 bare = dye * (.8 + .43 * s) * (1. + grain * .006);
  vec3 dyed = dye * (.8 + .5 * s) + vec3(.96, .98, 1.) * .03 * s * s * (1. + grain * .05);
  return mix(bare, dyed, gloss(dye)) * (1. - .06 * dark);
}
/** A polished edge. It shows the room: softbox above, floor below. */
vec3 bevel(vec3 dye, vec2 p, vec2 slope, float dark) {
  float toward = dot(slope, vec2(-.3, -.95));
  float room = mix(.42, 1.42, smoothstep(-.75, .8, toward));
  float s = sweep(p, vec2(slope.x * .25, 0.));
  vec3 bare = min(dye * room * (.92 + .22 * s), vec3(.98));
  vec3 dyed = dye * room * .9 + vec3(.95, .97, 1.) * .16 * smoothstep(0., .9, toward) * (.12 + s);
  return mix(bare, dyed, gloss(dye)) * (1. - .06 * dark);
}
/** Down a narrow gap: black at the top, where the edge above shades it. */
vec3 gap(float down, float dark) {
  return mix(mix(vec3(.04), vec3(.15, .152, .156), down), vec3(.0035, .0036, .0038), dark);
}
/** Half a level of noise, so long soft gradients do not band. */
float dither(vec2 p) {
  vec2 q = floor(p * 2.);
  return (hash(q) + hash(q + 71.3) - 1.) / 255.;
}
/** Lays a linear colour over premultiplied paint. */
vec4 lay(vec4 under, vec3 ink, float alpha) {
  return vec4(toSrgb(ink), 1.) * alpha + under * (1. - alpha);
}
/** The bottom of a gap. */
const vec3 VOID = vec3(.0035, .0036, .0038);
/** The small bulb behind every display. */
const vec3 BULB = vec3(1., .74, .42);
`;
