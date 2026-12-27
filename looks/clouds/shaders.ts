import {SHAPE_UNIFORMS, TRAIL} from 'astryx-skeuomorphic/scene';

/** Soft lumps with no fine grain: at most three sizes, so nothing looks torn or marbled. */
const PUFF = /* glsl */ `
float puff(vec2 p) { return .62 * valueNoise(p) + .27 * valueNoise(p * 2.1 + 4.) + .11 * valueNoise(p * 4.3 + 9.); }
/** Where the cloud has been pushed open, with a loose edge. */
float parted(vec4 t, vec2 p, float time) {
  return smoothstep(0., 1., t.x * 1.75 - .8 * puff((p - t.yz * 18.) * .02 + time * .02));
}
`;

/** Open sky with cloud over it. At night there are a few stars in the gaps. */
export const SKY = /* glsl */ `
${TRAIL}
${PUFF}
uniform vec3 u_high, u_low, u_cloud, u_shade;
uniform float u_time, u_dark;
in vec2 v_scene;
out vec4 color;
void main() {
  vec2 p = v_scene;
  vec4 t = trail(p);
  float open = parted(t, p, u_time);
  vec3 c = mix(u_high, u_low, smoothstep(0., 900., p.y));
  // The light behind it all, up on the right.
  vec2 sun = (p - vec2(900., 120.)) / 620.;
  c += mix(vec3(.05, .042, .02), vec3(.045, .048, .055), u_dark) * exp(-dot(sun, sun) * 1.6);
  vec2 at = floor(p / 46.), star = (at + .2 + .6 * vec2(hash(at), hash(at + 7.))) * 46.;
  float r = length(p - star);
  c += u_dark * step(.72, hash(at + 3.)) * .5 * exp(-r * r / 1.6) * (.6 + .4 * sin(u_time * .9 + hash(at) * 40.));

  // Heaped cloud, lit from above: what rises over the part below it is bright.
  vec2 q = (p - t.yz * 26.) * vec2(.0034, .0060) + vec2(-u_time * .014, 0.);
  vec2 up = vec2(0., .16);
  float a = puff(q + .30 * puff(q * 1.9 + 3.)), b = puff(q - up + .30 * puff((q - up) * 1.9 + 3.));
  float cover = smoothstep(.36, .62, a + .06) * (1. - .97 * open);
  c = mix(c, mix(u_shade, u_cloud, clamp(.62 + (a - b) * 2.2, 0., 1.)), cover * .95);
  color = vec4(c, 1.);
}`;

/** A bank of cloud with something on it. What opens above the page is dense right to its edge. */
export const BANK = /* glsl */ `
${SHAPE_UNIFORMS}
${TRAIL}
${PUFF}
uniform vec3 u_shade, u_lining;
uniform float u_feather;
uniform bool u_isLayer;
out vec4 color;
void main() {
  vec2 p = v_scene;
  vec4 t = trail(p);
  float open = parted(t, p, u_time);
  vec2 drift = p - t.yz * 26.;
  float d = roundedBox(v_local, u_half, u_radii);
  float y = v_local.y / u_half.y;
  vec3 shade = u_shade * mix(vec3(1.), u_color.rgb / max(max(u_color.r, u_color.g), u_color.b), .85);
  float fine = puff(drift * .03 + u_time * .015);
  if (u_isLayer) {
    float lit = clamp(1. - .30 * smoothstep(-46., 0., d) * smoothstep(.0, 1., y) + .10 * (fine - .5), 0., 1.);
    float a = smoothstep(.5, -.5, d * u_dpr);
    color = vec4(mix(shade, u_color.rgb, lit), 1.) * a * u_opacity;
    return;
  }
  // Its edge swells and sinks slowly, a little past the box and a little short of it.
  float f = u_feather;
  float lump = valueNoise(drift * .0125 + u_id * 3.1 + u_time * .02);
  float body = d - f * 1.6 * (lump - .4) - f * .2 * (fine - .5) + f * open * smoothstep(-2. * f, .4 * f, d);
  float a = smoothstep(.85 * f, -.85 * f, body);
  float below = smoothstep(-.2, 1., y);
  float lit = clamp(1.03 - smoothstep(-2.4 * f, .4 * f, body) * (.16 + .55 * below) * 1.05 + .06 * (fine - .5), 0., 1.);
  vec3 c = mix(shade, u_color.rgb, lit);
  // A silver lining: the light is behind what is chosen.
  float rim = exp(-pow((d - .2 * f - .5 * f * (lump - .4)) / (.34 * f), 2.));
  c = mix(c, u_lining, rim * u_on * .9);
  a = max(a, rim * u_on * .8) * (1. - .42 * open);
  // It throws a soft shade on the cloud below, further down when it is picked out.
  float under = roundedBox(v_local - vec2(0., .8 * f + 2.), u_half, u_radii) - f * 1.6 * (lump - .4);
  float thrown = .26 * smoothstep(1.5 * f, -f, under) * (1. - .6 * open);
  vec3 dim = u_shade * mix(.80, .42, u_dark);
  float whole = a + thrown * (1. - a);
  color = vec4(c * a + dim * thrown * (1. - a), whole) * u_opacity;
}`;

/** The soft picture, laid down at full size. */
export const LAY = /* glsl */ `
uniform sampler2D u_soft;
uniform vec4 u_view;
in vec2 v_scene;
out vec4 color;
void main() {
  vec2 q = (v_scene - u_view.xy) / u_view.zw;
  vec4 c = textureLod(u_soft, vec2(q.x, 1. - q.y), 0.);
  color = vec4(c.rgb + (hash(gl_FragCoord.xy) - .5) / 200., c.a);
}`;

/** A gap in the bank, through to the sky. */
export const GAP = /* glsl */ `
${SHAPE_UNIFORMS}
${TRAIL}
${PUFF}
uniform vec3 u_shade;
out vec4 color;
void main() {
  float d = roundedBox(v_local, u_half, u_radii);
  float in_ = smoothstep(.9, -.9, d);
  float deep = min(9., min(u_half.x, u_half.y) * .55);
  float lip = 1. - smoothstep(0., deep, -roundedBox(v_local - vec2(0., deep * .4), u_half, u_radii));
  float wisp = valueNoise((v_scene - trail(v_scene).yz * 20.) * .024 + u_time * .05) * (1. - u_on);
  vec3 c = u_color.rgb * (1. - mix(.10, .28, u_dark) * lip) + (wisp - .5) * mix(.022, .016, u_dark);
  // The lower lip of the gap catches the light.
  float edge = exp(-pow((d - .6) / 1.1, 2.)) * smoothstep(.1, 1., v_local.y / u_half.y);
  float shine = edge * mix(.6, .05, u_dark);
  float over = shine * (1. - in_);
  color = vec4(c * in_ + over, in_ + over) * u_opacity;
}`;

/** A small, dense cloud to press: lit from above, soft at the edge, plump underneath. */
export const PUFFBALL = /* glsl */ `
${SHAPE_UNIFORMS}
${PUFF}
uniform vec3 u_shade;
out vec4 color;
void main() {
  float up = 1. - .8 * u_press;
  float y = v_local.y / u_half.y;
  float small = min(u_half.x, u_half.y);
  float broad = valueNoise(v_scene * .03 + u_id * 2.7 + u_time * .06 + u_busy.y * 2.);
  float d = roundedBox(v_local, u_half, u_radii);
  float soft = 1.1;
  float a = smoothstep(soft, -soft, d);
  vec3 face = u_color.rgb;
  float luma = dot(face, vec3(.3, .59, .11));
  // Volume: bright on the crown, turning to shade below, with slow billows in it.
  float belly = smoothstep(-.15, 1.1, y + .55 * (broad - .5)) * smoothstep(-small * .95, 0., d);
  vec3 dusk = luma > .5 ? mix(face * .86, u_shade * mix(1., 1.9, u_dark), .45) : face * .74;
  vec3 c = mix(face, dusk, belly * mix(.85, .35, u_press));
  float crown = smoothstep(.1, -1., y) * smoothstep(-small * .8, -1., d) * up;
  c += (1. - c) * crown * mix(luma > .5 ? .8 : .17, luma > .5 ? .5 : .13, u_dark);
  c *= 1. - .10 * u_press - .05 * u_press * smoothstep(1., -1., y);
  c += u_hover * .02;
  c = mix(c, c * .9 + .06, simmer());
  float under = roundedBox(v_local - vec2(0., 1. + 3.5 * up), u_half, u_radii);
  float thrown = softShadow(under, 2. + 5. * up) * mix(.24, .42, u_dark) * mix(.55, 1., up) * (1. - .7 * u_disabled);
  vec3 dim = u_shade * mix(.42, .12, u_dark);
  color = vec4(c * a + dim * thrown * (1. - a), a + thrown * (1. - a)) * u_opacity;
}`;
