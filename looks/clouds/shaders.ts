import {SHAPE_UNIFORMS, TRAIL} from 'astryx-skeuomorphic/scene';

/** Soft lumps with no fine grain: at most three sizes, so nothing looks torn or marbled. */
const PUFF = /* glsl */ `
float puff(vec2 p) { return .62 * valueNoise(p) + .27 * valueNoise(p * 2.1 + 4.) + .11 * valueNoise(p * 4.3 + 9.); }
/** Where the cloud has been pushed open, with a loose edge. */
float parted(vec4 t, vec2 p, float time) {
  return smoothstep(0., 1., t.x * 1.75 - .8 * puff((p - t.yz * 18.) * .02 + time * .02));
}
`;

/**
 * Open sky with cloud over it, and a rainbow or the Milky Way behind. Its alpha is
 * how much of the sky is covered, for the sharp things that are drawn in it later.
 */
export const SKY = /* glsl */ `
${TRAIL}
${PUFF}
uniform vec3 u_high, u_low, u_cloud, u_shade;
uniform float u_time, u_dark, u_wide;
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
  // One bow to each stretch of page, so that there is always one to find.
  vec2 bow = vec2(p.x - u_wide * .62, mod(p.y, 980.) - 860.);
  float across = (length(bow) - (560. + 30. * puff(p * .003))) / 78.;
  // Violet inside, red outside.
  vec3 hues = .5 + .5 * cos(6.28318 * (.39 * (1. - across) - vec3(.0, .33, .67)));
  float arc = exp(-pow(across * 1.5, 4.)) * smoothstep(40., -160., bow.y);
  c = mix(c, mix(vec3(.93), hues, .32), arc * .5 * (1. - u_dark));
  // The Milky Way slants down the page.
  float way = (p.x * .55 + p.y - 260. - 620. * floor((p.x * .55 + p.y) / 620.)) / 130.;
  c += u_dark * exp(-way * way) * (.35 + .9 * puff(p * .011)) * vec3(.050, .056, .070);

  // Heaped cloud, lit from above: what rises over the part below it is bright.
  vec2 q = (p - t.yz * 26.) * vec2(.0034, .0060) + vec2(-u_time * .014, 0.);
  vec2 up = vec2(0., .16);
  float a = puff(q + .30 * puff(q * 1.9 + 3.)), b = puff(q - up + .30 * puff((q - up) * 1.9 + 3.));
  float cover = smoothstep(.36, .62, a + .06) * (1. - .97 * open);
  c = mix(c, mix(u_shade, u_cloud, clamp(.62 + (a - b) * 2.2, 0., 1.)), cover * .95);
  color = vec4(c, cover * .95);
}`;

/** What is behind a chosen card, and shines round it: the sun, or by night the moon. */
export const ORB = /* glsl */ `
${SHAPE_UNIFORMS}
${PUFF}
uniform vec3 u_orb; // its middle and its size
uniform vec3 u_shine;
out vec4 color;
void main() {
  vec2 r = v_scene - u_orb.xy;
  float d = length(r) - u_orb.z;
  float disc = smoothstep(2.2, -2.2, d);
  // Its seas, where they are on the real one.
  vec2 q = r / u_orb.z;
  vec2 s1 = q - vec2(-.38, -.22), s2 = q - vec2(.12, -.34), s3 = q - vec2(.36, -.02), s4 = q - vec2(-.24, .30);
  float seas = min(1., exp(-dot(s1, s1) * 9.) + .9 * exp(-dot(s2, s2) * 15.) + .8 * exp(-dot(s3, s3) * 13.) + .5 * exp(-dot(s4, s4) * 14.));
  vec3 sun = mix(vec3(1., .985, .90), vec3(1., .90, .62), smoothstep(-u_orb.z, 0., d));
  vec3 moon = mix(vec3(.93, .95, .96), vec3(.66, .70, .735), seas * .8) * (1. - .16 * smoothstep(-u_orb.z * .5, 0., d));
  float halo = exp(-max(d, 0.) / 15.) * mix(.75, .34, u_dark) + exp(-max(d, 0.) / 32.) * mix(.35, .14, u_dark) * smoothstep(80., 40., d);
  float a = max(disc, min(halo, 1.) * (1. - disc));
  color = vec4(mix(u_shine, mix(sun, moon, u_dark), disc), 1.) * a * u_on * u_opacity;
}`;

/** A bank of cloud with something on it. */
export const BANK = /* glsl */ `
${SHAPE_UNIFORMS}
${TRAIL}
${PUFF}
uniform vec3 u_shade, u_shine, u_orb;
uniform float u_feather, u_cast;
out vec4 color;
void main() {
  vec2 p = v_scene;
  vec4 t = trail(p);
  float open = parted(t, p, u_time);
  // It is thin where the sun is behind it, and can be cleared from there.
  float near = u_on * smoothstep(3.4, .7, length(p - u_orb.xy) / u_orb.z);
  open = max(open, near * .30);
  vec2 drift = p - t.yz * 26.;
  float d = roundedBox(v_local, u_half, u_radii);
  float y = v_local.y / u_half.y;
  vec3 shade = u_shade * mix(vec3(1.), u_color.rgb / max(max(u_color.r, u_color.g), u_color.b), .85);
  float fine = puff(drift * .03 + u_time * .015);
  // Its edge swells and sinks slowly, a little past the box and a little short of it.
  float lump = valueNoise(drift * mix(.030, .0125, smoothstep(4., 14., u_feather)) + u_id * 3.1 + u_time * .02);
  float f = u_feather;
  float body = d - f * 1.6 * (lump - .28) - f * .2 * (fine - .5) + f * open * smoothstep(-2. * f, .4 * f, d);
  float a = smoothstep(.85 * f, -.85 * f, body);
  float below = smoothstep(-.2, 1., y);
  float lit = clamp(1.03 - smoothstep(-2.4 * f, .4 * f, body) * (.16 + .55 * below) * 1.05 + .06 * (fine - .5), 0., 1.);
  vec3 c = mix(shade, u_color.rgb, lit);
  // Lit from behind, its thin edge glows, most of all beside the sun.
  float far = length(p - u_orb.xy);
  float rim = exp(-pow((body - .1 * f) / (.95 * f), 2.)) * u_on * (.50 + .50 * exp(-far / 150.));
  c = mix(c, u_shine, max(rim, u_on * mix(.55, .16, u_dark) * exp(-far / 64.)));
  rim *= smoothstep(u_orb.z * .7, u_orb.z * 1.4, far);
  a = (a + (1. - a) * rim) * (1. - mix(.42, mix(.92, .70, u_dark), near) * open);
  // It throws a soft shade on the cloud below, further down when it is picked out.
  float under = roundedBox(v_local - vec2(0., .8 * f + 2.), u_half, u_radii) - f * 1.6 * (lump - .28);
  float thrown = u_cast * smoothstep(1.5 * f, -f, under) * (1. - .6 * open) * (1. - near);
  vec3 dim = u_shade * mix(.80, .42, u_dark);
  float whole = a + thrown * (1. - a);
  color = vec4(c * a + dim * thrown * (1. - a), whole) * u_opacity;
}`;

/** The soft picture at full size, with what is small and sharp in the sky: stars, or birds. */
export const LAY = /* glsl */ `
uniform sampler2D u_soft;
uniform vec4 u_view;
uniform vec4 u_flight; // where it set off, and which way
uniform float u_flown; // seconds since then, or less than 0
uniform float u_time, u_dark, u_dpr;
in vec2 v_scene;
out vec4 color;
/** Stars on a loose grid, each with its own size and its own slow twinkle. */
float stars(vec2 p, float grid, float some, float size) {
  vec2 at = floor(p / grid);
  float kind = hash(at + 3.);
  if (kind < some) return 0.;
  float r = length(p - (at + .15 + .7 * vec2(hash(at), hash(at + 7.))) * grid);
  float turn = hash(at + 11.);
  float beat = .5 + .5 * sin(u_time * (.7 + 1.5 * turn) + turn * 40.);
  float bright = mix(.35, 1., hash(at + 23.)) * mix(.35, 1., beat * beat);
  return bright * (smoothstep(size + .35 / u_dpr, size - .35 / u_dpr, r) + .05 * exp(-r / (size * 2.)));
}
/** One bird far off: two bent wings that beat, then glide. */
float bird(vec2 p, float size, float turn) {
  p /= size;
  float side = abs(p.x);
  float beat = sin(u_flown * 9. + turn) * smoothstep(-.2, .5, sin(u_flown * 1.3 + turn));
  float wing = p.y + (.55 + .55 * beat) * side * (1.5 - side) - .25;
  float thick = .15 * (1. - side) + .02;
  return smoothstep(.14, 0., abs(wing) - thick) * smoothstep(1.05, .9, side);
}
void main() {
  vec2 q = (v_scene - u_view.xy) / u_view.zw;
  vec4 c = textureLod(u_soft, vec2(q.x, 1. - q.y), 0.);
  float clear = smoothstep(.10, .75, 1. - c.a);
  if (clear > 0.) {
    if (u_dark > .5) {
      float shine = stars(v_scene, 17., .62, .50) * .70 + stars(v_scene + 40., 58., .55, .82);
      if (u_flown >= 0.) {
        // A shooting star, thin at its tail.
        vec2 way = normalize(u_flight.zw + vec2(0., .35));
        vec2 r = v_scene - u_flight.xy - way * u_flown * 820.;
        float back = -dot(r, way), off = dot(r, vec2(-way.y, way.x));
        float tail = step(0., back) * exp(-back / 60.);
        shine += (tail * exp(-off * off / 1.1) + exp(-dot(r, r) / 3.)) * smoothstep(1., .5, u_flown);
      }
      c.rgb += vec3(.93, .97, 1.) * shine * clear;
    } else if (u_flown >= 0.) {
      vec2 r = v_scene - u_flight.xy - u_flight.zw * u_flown * 85.;
      r.y += u_flown * 7.;
      float ahead = u_flight.z < 0. ? -1. : 1.;
      float birds = 0.;
      for (int i = 0; i < 5; i++) {
        float k = float(i);
        vec2 slot = vec2(-ahead * abs(k - 1.6) * 21., (k - 1.6) * 13.) + 4. * sin(u_flown * .8 + k * vec2(2.1, 1.3));
        vec2 at = r - slot;
        if (dot(at, at) < 190.) birds = max(birds, bird(at, 8. - .6 * k, k * 1.9));
      }
      c.rgb = mix(c.rgb, vec3(.24, .29, .32), birds * .9 * clear * smoothstep(0., .4, u_flown) * smoothstep(7., 5., u_flown));
    }
  }
  color = vec4(c.rgb + (hash(gl_FragCoord.xy) - .5) / 200., 1.);
}`;

/** A misty hollow in the bank. It has no rim: the cloud thins out into it. */
export const GAP = /* glsl */ `
${SHAPE_UNIFORMS}
${TRAIL}
${PUFF}
uniform vec3 u_shade;
out vec4 color;
void main() {
  float small = min(u_half.x, u_half.y);
  float soft = clamp(small * .34, 1.6, 6.);
  vec2 drift = v_scene - trail(v_scene).yz * 20.;
  float lump = valueNoise(drift * .035 + u_id * 2.3 + u_time * .03) - .5;
  float d = roundedBox(v_local, u_half, u_radii) - soft * .55 * lump;
  float a = smoothstep(soft * .75, -soft * .75, d);
  // Deepest under the upper edge, where the cloud hangs over it.
  float deep = min(16., small * .9);
  float hung = 1. - smoothstep(-soft, deep, -roundedBox(v_local - vec2(0., deep * .35), u_half, u_radii));
  float wisp = puff(drift * vec2(.012, .022) + u_id + vec2(-u_time * .03, 0.)) - .5;
  vec3 c = u_color.rgb * (1. - mix(.07, .22, u_dark) * hung) + wisp * mix(.075, .045, u_dark) * (1. - u_on);
  a *= u_opacity;
  color = vec4(c, 1.) * a;
}`;

/** A small cloud to press: lit from above, plump underneath, and soft all round. */
export const PUFFBALL = /* glsl */ `
${SHAPE_UNIFORMS}
${PUFF}
uniform vec3 u_shade;
out vec4 color;
void main() {
  float up = 1. - .8 * u_press;
  float y = v_local.y / u_half.y;
  float small = min(u_half.x, u_half.y);
  float soft = clamp(small * .26, 1.3, 4.8);
  float broad = valueNoise(v_scene * .034 + u_id * 2.7 + u_time * .06 + u_busy.y * 2.);
  float fine = puff(v_scene * .05 + u_id * 1.7 + u_time * .04);
  // A little outside its box, so what is written on it lies on the thick of it.
  float d = roundedBox(v_local, u_half, u_radii) - soft * (.25 + .7 * (broad - .5) * up);
  float a = smoothstep(soft * .8, -soft * .8, d);
  vec3 face = u_color.rgb;
  float luma = dot(face, vec3(.3, .59, .11));
  float pale = step(.5, luma);
  // Volume: bright on the crown, turning to shade below, with slow billows in it.
  float belly = smoothstep(-.3, 1.15, y + .7 * (fine - .5)) * smoothstep(-small * 1.1, soft, d);
  vec3 dusk = mix(face * .80, mix(face * .86, u_shade * mix(1., 1.9, u_dark), .5), pale);
  vec3 c = mix(face, dusk, belly * mix(.9, .35, u_press));
  // Dark cloud pales where it thins out, so its edge reads as vapour and not as a blur.
  c = mix(c, u_shade, (1. - pale) * smoothstep(-soft * 1.1, soft * .7, d) * .55 * (1. - u_dark));
  float crown = smoothstep(.35, -1.1, y) * smoothstep(-small * 1.1, 0., d) * up;
  c += (1. - c) * crown * mix(.15, mix(.8, .4, u_dark), pale);
  c += (fine - .5) * .05 * (1. - pale) * up;
  c *= 1. - .10 * u_press;
  c += u_hover * .02;
  c = mix(c, c * .9 + .06, simmer());
  float under = roundedBox(v_local - vec2(0., 2. + 3. * up), u_half, u_radii) - soft * .5;
  float thrown = softShadow(under, 3. + 6. * up) * mix(.17, .36, u_dark) * mix(.5, 1., up) * (1. - .7 * u_disabled);
  vec3 dim = u_shade * mix(.50, .12, u_dark);
  color = vec4(c * a + dim * thrown * (1. - a), a + thrown * (1. - a)) * u_opacity;
}`;
