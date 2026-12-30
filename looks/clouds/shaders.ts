import {SHAPE_UNIFORMS, TRAIL} from 'astryx-skeuomorphic/scene';

/**
 * Soft lumps. Each size is turned against the last, so they heap up loosely and
 * never line up. Nothing is bent by anything else: that runs like oil on water.
 */
const PUFF = /* glsl */ `
const mat2 TURN = mat2(.80, .60, -.60, .80);
float puff(vec2 p) {
  float sum = .52 * valueNoise(p);
  p = TURN * p * 2.03 + 4.;
  sum += .26 * valueNoise(p);
  p = TURN * p * 2.07 + 9.;
  sum += .14 * valueNoise(p);
  p = TURN * p * 2.11 + 2.;
  return sum + .08 * valueNoise(p);
}
/** The same without its two smallest sizes, for edges: those would look torn. Around 0. */
float loose(vec2 p) { return .68 * valueNoise(p) + .32 * valueNoise(TURN * p * 2.03 + 4.) - .5; }
/** Where the cloud has been pushed open, with a loose edge. */
float parted(vec4 t, vec2 p, float time) {
  return smoothstep(0., 1., t.x * 1.75 - .8 * puff((p - t.yz * 18.) * .02 + time * .02));
}
`;

/** The sky with nothing in front of it, and the light it gives. */
const HEAVENS = /* glsl */ `
uniform vec3 u_high, u_low;
vec3 heavens(vec2 p) {
  vec3 c = mix(u_high, u_low, smoothstep(0., 900., p.y));
  // The light behind it all, up on the right.
  vec2 sun = (p - vec2(900., 120.)) / 620.;
  c += mix(vec3(.05, .042, .02), vec3(.045, .048, .055), u_dark) * exp(-dot(sun, sun) * 1.6);
  // The Milky Way slants down the page.
  float way = (p.x * .55 + p.y - 260. - 620. * floor((p.x * .55 + p.y) / 620.)) / 130.;
  c += u_dark * exp(-way * way) * (.35 + .9 * puff(p * .011)) * vec3(.050, .056, .070);
  return c;
}
`;

/** Stars on a loose grid, each with its own size and its own slow twinkle. */
const STARS = /* glsl */ `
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
`;

/**
 * Colour is the light of the sky on a cloud: low sun, dusk or a clear noon, from
 * the hue the theme gave it. What is wrong is weather: a dark sky, haze before a
 * low sun, or the sky clearing. The storm itself, with its lightning, is for a button that is loading.
 */
const LIGHT = /* glsl */ `
/** The colour of the light, brighter and clearer than the cloud it falls on. */
vec3 lightOf(vec3 tint, float dark) {
  float grey = dot(tint, vec3(.3, .59, .11));
  return clamp(vec3(grey) + (tint - grey) * mix(1.75, 1.45, dark) + mix(.0, .03, dark), 0., 1.);
}
/** The same for a status: one light for the field, and for the weather under it. */
vec3 weatherLight(vec3 tint, float dark) { return lightOf(tint, dark) * mix(1., .90, dark); }
float hueOf(vec3 c) { return max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b)); }
/** Cloud with that light on it: plain at the top, and deeper toward the light, which reach (0 to 1) says. */
vec3 sunset(vec3 tint, vec3 plain, float reach, float dark) {
  vec3 light = lightOf(tint, dark);
  float warm = smoothstep(-.02, .06, light.r - light.b);
  // Near the horizon a warm sky turns to gold, and a cool one pales.
  vec3 low = mix(light, mix(mix(light, vec3(1.), .35), mix(vec3(.99, .90, .76), vec3(.44, .34, .24), dark), warm), .5);
  return mix(mix(mix(plain, tint, .55), light, smoothstep(.10, .72, reach)), low, smoothstep(.62, 1.12, reach));
}
/** One stroke of lightning, at seconds into it: it jumps up, dips, strikes once more and dies away. */
float strokeAt(float at) {
  float first = smoothstep(0., .03, at) * exp(-max(at - .05, 0.) * 16.);
  float again = smoothstep(.17, .20, at) * exp(-max(at - .22, 0.) * 8.);
  return max(.8 * first, again);
}
/**
 * Lightning inside a cloud: x is the light it throws through it, y the bolt itself.
 * One stroke to a round, each in a new place. at is in half heights, wide how many of them it is across.
 */
vec2 lightning(vec2 at, float wide, float seed, float turn, float seconds) {
  float t = turn + .72;
  float round = floor(t);
  float bright = strokeAt(fract(t) * seconds);
  if (bright < .004) return vec2(0.);
  float x = (hash(vec2(round, seed)) * 1.5 - .75) * wide;
  vec2 r = (at - vec2(x, -.15)) / vec2(max(1.5, wide * .34), 1.5);
  float glow = exp(-dot(r, r)) * (.72 + .56 * valueNoise(at * .9 + seed));
  // A crooked line from the top of the cloud, thinner as it goes down.
  float bend = (valueNoise(vec2(at.y * 2.3, round * 7. + seed)) - .5) * 1.1 + (valueNoise(vec2(at.y * 6.5, round * 3.)) - .5) * .34;
  float off = abs(at.x - x - bend) / mix(.075, .03, smoothstep(-1., .9, at.y));
  float bolt = exp(-off * off) * smoothstep(-1.05, -.7, at.y) * smoothstep(1., .35, at.y);
  return vec2(glow, bolt) * bright;
}
`;

/**
 * Open sky with cloud over it, and by night the Milky Way behind. Its alpha is
 * how much of the sky is covered, for the sharp things that are drawn in it later.
 */
export const SKY = /* glsl */ `
${TRAIL}
${PUFF}
uniform float u_time, u_dark;
${HEAVENS}
uniform vec3 u_cloud, u_shade;
in vec2 v_scene;
out vec4 color;
void main() {
  vec2 p = v_scene;
  vec4 t = trail(p);
  float open = parted(t, p, u_time);
  vec3 c = heavens(p);

  // Heaped cloud, lit from above: what rises over the part below it is bright.
  vec2 q = (p - t.yz * 26.) * vec2(.0030, .0052) + vec2(-u_time * .014, 0.);
  float a = puff(q), b = puff(q - vec2(-.05, .22));
  float cover = smoothstep(.34, .70, a + .06) * (1. - .97 * open);
  c = mix(c, mix(u_shade, u_cloud, clamp(.74 + (a - b) * 1.3, 0., 1.)), cover * .95);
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
  vec2 p = v_scene;
  vec2 r = p - u_orb.xy;
  float d = length(r) - u_orb.z;
  float disc = smoothstep(.75, -.75, d * u_dpr);
  // Its seas, where they are on the real one.
  vec2 q = r / u_orb.z;
  vec2 s1 = q - vec2(-.38, -.22), s2 = q - vec2(.12, -.34), s3 = q - vec2(.36, -.02), s4 = q - vec2(-.24, .30);
  float seas = exp(-dot(s1, s1) * 9.) + .9 * exp(-dot(s2, s2) * 15.) + .8 * exp(-dot(s3, s3) * 13.) + .5 * exp(-dot(s4, s4) * 14.);
  // Soft shores, and a few bright craters.
  seas = clamp(smoothstep(.12, 1.05, seas + .22 * (valueNoise(q * 3.4 + 7.) - .5)), 0., 1.);
  float crater = exp(-pow(length(q - vec2(-.08, .66)) * 13., 2.)) + .7 * exp(-pow(length(q - vec2(-.42, .02)) * 15., 2.)) + .5 * exp(-pow(length(q - vec2(.5, .42)) * 16., 2.));
  vec3 sun = mix(vec3(1., .985, .92), vec3(1., .93, .74), smoothstep(-u_orb.z, 0., d));
  vec3 moon = (mix(vec3(.93, .95, .96), vec3(.66, .70, .735), seas * .8) + .07 * crater) * (1. - .16 * smoothstep(-u_orb.z * .5, 0., d));
  float halo = exp(-max(d, 0.) / 15.) * mix(.42, .20, u_dark) + exp(-max(d, 0.) / 32.) * mix(.18, .08, u_dark) * smoothstep(80., 40., d);
  // Its lower part is behind the card's own cloud.
  float a = max(disc, min(halo, 1.) * (1. - disc));
  color = vec4(mix(u_shine, mix(sun, moon, u_dark), disc), 1.) * a * mix(1., mix(.9, .7, u_dark) * (1. - .55 * smoothstep(-.5, .9, q.y + .7 * (puff(p * .03 + u_time * .02) - .5))), disc) * u_on * u_opacity;
}`;

/** A bank of cloud with something on it. */
export const BANK = /* glsl */ `
${SHAPE_UNIFORMS}
${TRAIL}
${PUFF}
${LIGHT}
uniform vec3 u_shade, u_shine, u_orb, u_plain, u_beyond;
uniform float u_feather, u_cast, u_deep, u_state;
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
  // Loose puffs where it is thin, and none of them in the thick of it.
  float fray = loose(drift * .027 + u_id + u_time * .03);
  float body = d - f * 1.1 * (lump - .28) - f * 1.15 * fray * smoothstep(-2.6 * f, 0., d) + f * open * smoothstep(-2. * f, .4 * f, d);
  float a = smoothstep(1.35 * f, -1.6 * f, body);
  float below = smoothstep(-.2, 1., y);
  float lit = clamp(1.03 - smoothstep(-2.4 * f, .4 * f, body) * (.10 + .38 * below) + .06 * (fine - .5), 0., 1.);
  vec3 c = mix(shade, u_color.rgb, lit);
  // The light comes from low down, so a cloud takes its colour from below.
  float hue = smoothstep(.003, .014, hueOf(u_color.rgb) - hueOf(u_plain));
  if (hue > 0.) {
    float reach = y * .5 + .5 + .5 * (valueNoise(drift * vec2(.007, .013) + u_id * 5.3) - .5) + .12 * v_local.x / u_half.x;
    vec3 sky = sunset(u_color.rgb, u_plain, reach, u_dark);
    c = mix(c, sky * mix(.90, 1., lit), hue);
  }
  if (u_state > 2.5) {
    float storm = smoothstep(-.5, 1., y + .8 * (fine - .5));
    c = mix(c, u_shade * mix(.86, .62, u_dark), storm * .55);
  }
  // Lit from behind, its thin edge glows, most of all beside the sun.
  float far = length(p - u_orb.xy);
  float rim = exp(-pow((body - .1 * f) / (1.25 * f), 2.)) * u_on * (.30 + .34 * exp(-far / 150.));
  c = mix(c, u_shine, max(rim, u_on * mix(.34, .10, u_dark) * exp(-far / 64.)));
  rim *= smoothstep(u_orb.z * .7, u_orb.z * 1.4, far);
  // In what opens above the page a gap shows sky, not the words on the page.
  c = mix(c, u_beyond, u_deep * open * .72);
  a = (a + (1. - a) * rim) * (1. - mix(mix(.42, .05, u_deep), mix(.92, .70, u_dark), near) * open);
  // It throws a soft shade on the cloud below, further down when it is picked out.
  float under = roundedBox(v_local - vec2(0., .8 * f + 2.), u_half, u_radii) - f * 1.1 * (lump - .28);
  float thrown = u_cast * mix(.7, .4, u_dark) * smoothstep(1.8 * f, -1.2 * f, under) * (1. - .6 * open) * (1. - near);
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
${STARS}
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
${HEAVENS}
${LIGHT}
uniform vec3 u_shade, u_plain, u_light;
uniform float u_state, u_isMist; // 1 with no cloud under it to be hollow in
out vec4 color;
void main() {
  float small = min(u_half.x, u_half.y);
  float soft = clamp(small * .34, 1.6, 6.);
  vec2 drift = v_scene - trail(v_scene).yz * 20.;
  float lump = valueNoise(drift * .035 + u_id * 2.3 + u_time * .03) - .5;
  float d = roundedBox(v_local, u_half, u_radii) - soft * (.35 * lump + .6 * loose(drift * .06 + u_id));
  float a = smoothstep(soft * .75, -soft * .75, d);
  // Deepest under the upper edge, where the cloud hangs over it.
  float deep = min(16., small * .9);
  float hung = 1. - smoothstep(-soft, deep, -roundedBox(v_local - vec2(0., deep * .35), u_half, u_radii));
  float wisp = puff(drift * vec2(.012, .022) + u_id + vec2(-u_time * .03, 0.)) - .5;
  // The sky behind shows through thin cloud, and more of it where the cloud is worn thin.
  vec3 sky = mix(heavens(v_scene) * mix(.97, 1., u_dark), u_plain, mix(.10, .0, u_dark));
  vec3 c = mix(sky, u_plain, clamp(wisp * 1.5 + .12, 0., 1.) * mix(.62, .30, u_dark));
  float thin = mix(.66, .60, u_dark) - .22 * wisp;
  // Over open sky it is the other way about: a thin mist that the sky shows through.
  c = mix(c, u_plain, u_isMist * .86);
  thin = mix(thin, mix(.84, .66, u_dark) + .30 * wisp, u_isMist);
  float y = v_local.y / u_half.y;
  if (u_state > .5) {
    // The light comes from below, where the message is. A storm hangs over it.
    float reach = smoothstep(-.6, 1.1, y + .8 * wisp);
    vec3 light = weatherLight(u_light, u_dark);
    if (u_state > 2.5) {
      vec3 storm = mix(u_shade * mix(.96, .60, u_dark), light, mix(.42, .30, u_dark)); // Pale enough by day for dark words.
      c = mix(mix(c, storm, .8), light, reach * .75);
    } else c = mix(c, light, reach * .85);
    thin = mix(thin, .93, max(reach, step(2.5, u_state)));
  }
  c = mix(c, u_color.rgb, u_on);
  c *= 1. - mix(.05, .24, u_dark) * hung * (1. - u_isMist);
  // A mist has an underside, as all cloud does.
  float under = smoothstep(-deep * .9, soft, roundedBox(v_local + vec2(0., soft * .6), u_half, u_radii)) * smoothstep(-.6, 1., y);
  c = mix(c, u_shade * mix(.90, 1.5, u_dark), under * mix(.75, .5, u_dark) * u_isMist * (1. - .8 * step(.5, u_state)));
  // A tick box or switch may stand on a panel as dark as itself. Moonlight on its far side shows where it is.
  float moonlit = u_dark * (1. - u_on) * step(small, 14.) * step(u_half.x, 30.);
  c += u_shade * moonlit * (.34 + 1.5 * exp(-pow((d + soft * .45) / 1.5, 2.)) * (.45 + .55 * y));
  thin = mix(thin, .95, moonlit);
  a *= mix(thin, 1., u_on) * u_opacity;
  color = vec4(c, 1.) * a;
}`;

/**
 * What a field says, as the weather under it, in one colour with the field: rain
 * for what is wrong, wind across a low sun for care, and rays of light for all well.
 */
export const WEATHER = /* glsl */ `
${SHAPE_UNIFORMS}
${PUFF}
${LIGHT}
uniform vec3 u_light;
uniform float u_state;
out vec4 color;
float rain(vec2 p, float grid, float speed, float seed) {
  p.x += p.y * .16;
  float column = floor(p.x / grid);
  float kind = hash(vec2(column, seed));
  float fall = p.y / 26. - u_time * speed * (.8 + .4 * kind) - kind * 13.;
  float drop = fract(fall);
  float off = abs(p.x - (column + .25 + .5 * kind) * grid);
  return smoothstep(.85, .1, off) * smoothstep(.1, .8, drop) * smoothstep(1., .85, drop) * step(.35, hash(vec2(column, floor(fall)) + seed));
}
void main() {
  vec2 size = 2. * u_half;
  vec2 p = v_local + u_half;
  float down = p.y / size.y;
  vec3 light = weatherLight(u_light, u_dark);
  // It has no edges of its own.
  float fade = smoothstep(0., 26., p.x) * smoothstep(0., 26., size.x - p.x) * smoothstep(-6., 8., p.y) * smoothstep(-2., 16., size.y - p.y);
  float haze = puff(v_scene * vec2(.014, .04) + vec2(-u_time * .03, 0.)) - .5;
  float veil = smoothstep(1.15, -.15, down) * (1. + .8 * haze);
  vec3 c = light;
  float a = veil * .8;
  if (u_state > 2.5) {
    float drops = max(rain(p, 5.5, 1.7, 1.), .7 * rain(p + 40., 3.8, 1.25, 7.)) * smoothstep(1.1, .3, down);
    c = mix(c, mix(light * vec3(.78, .70, .72), mix(light, vec3(1.), .4), u_dark), drops * .5);
    a = max(a, drops * .5);
  } else if (u_state > 1.5) {
    // Haze blows across the sun in long gusts, and dims it as it goes by.
    vec2 r = (p - size * vec2(.74, .25)) / (size * vec2(.44, .85));
    vec2 q = vec2(v_scene.x - u_time * 34., v_scene.y + 3. * sin(v_scene.x * .02 - u_time * .7));
    float gust = smoothstep(.36, .70, .62 * valueNoise(q * vec2(.016, .15) + u_id) + .38 * valueNoise(q * vec2(.034, .27) - vec2(u_time * .5, u_id)));
    float sun = exp(-dot(r, r) * 1.5) * (1. - .45 * gust);
    c = mix(c, lightOf(light, u_dark), clamp(sun * .6 + gust * .5, 0., 1.));
    a = max(a * (.55 + .55 * gust), sun * .95);
  } else {
    // Two fans of rays from one break, sliding past each other, so they widen, cross and fade.
    vec2 from = vec2(size.x * .34 + 10. * sin(u_time * .23), -64.);
    float turn = atan(p.x - from.x, p.y - from.y);
    float rays = smoothstep(.30, .72, valueNoise(vec2(turn * 8. + u_time * .34, u_id))) * .62 + smoothstep(.35, .75, valueNoise(vec2(turn * 13. - u_time * .27, u_id + 9.))) * .48;
    rays *= .82 + .18 * sin(u_time * .9 + turn * 3.);
    c = mix(c, lightOf(light, u_dark), rays * .6);
    a = smoothstep(1.3, -.1, down) * (.28 + .75 * rays);
  }
  color = vec4(c, 1.) * clamp(a, 0., .95) * fade * u_opacity;
}`;

/** A small cloud to press: lit from above, plump underneath, and soft all round. */
export const PUFFBALL = /* glsl */ `
${SHAPE_UNIFORMS}
${PUFF}
${LIGHT}
uniform vec3 u_shade;
uniform float u_isLight; // 1 for one with no colour of its own, which may be thinner
uniform float u_isWisp; // 1 for a shred that is thin all through
uniform float u_glow;   // light behind it, 0 for none
uniform vec3 u_shine;
out vec4 color;
void main() {
  float up = 1. - .8 * u_press;
  float y = v_local.y / u_half.y;
  float small = min(u_half.x, u_half.y);
  float soft = clamp(max(small * .26, min(small * .5, 2.2)), 1.3, 4.8);
  float broad = valueNoise(v_scene * .034 + u_id * 2.7 + u_time * .06 + u_busy.y * .25);
  float fine = puff(v_scene * .05 + u_id * 1.7 + u_time * .04);
  // A little outside its box, so what is written on it lies on the thick of it.
  // Loading, it is a thundercloud: dark, heavy and slow, with a stroke of lightning now and then.
  float storm = u_busy.x;
  float d = roundedBox(v_local, u_half, u_radii) - soft * (.25 + (.45 * (broad - .5) + .6 * loose(v_scene * .06 + u_id + u_time * .05)) * up);
  float a = smoothstep(soft * .9, -soft * 1., d);
  vec3 face = u_color.rgb;
  float luma = dot(face, vec3(.3, .59, .11));
  float pale = step(.5, luma);
  // Volume: bright on the crown, turning to shade below, with slow billows in it.
  float belly = smoothstep(-.3, 1.15, y + .7 * (fine - .5)) * smoothstep(-small * 1.1, soft, d);
  vec3 dusk = mix(face * .80, mix(face * .86, u_shade * mix(1., 1.9, u_dark), .5), pale);
  vec3 c = mix(face, dusk, belly * mix(.62, .35, u_press));
  // Dark cloud pales where it thins out, so its edge reads as vapour and not as a blur.
  c = mix(c, u_shade, (1. - pale) * smoothstep(-soft * 1.1, soft * .7, d) * .55 * (1. - u_dark));
  float crown = smoothstep(.35, -1.1, y) * smoothstep(-small * 1.1, 0., d) * up;
  c += (1. - c) * crown * mix(.06, mix(.45, .18, u_dark), pale);
  c += (fine - .5) * .05 * (1. - pale) * up;
  // A coloured shred is lit as a coloured bank is.
  float hue = u_isWisp * smoothstep(.02, .05, hueOf(face));
  if (hue > 0.) c = mix(c, sunset(face, mix(face, vec3(1.), mix(.6, .06, u_dark)), y * .5 + .5 + .4 * (fine - .5) + .14 * v_local.x / u_half.x, u_dark), hue);
  c *= 1. - .10 * u_press;
  c += u_hover * .02;
  float murk = valueNoise(v_scene * .04 + vec2(u_busy.y * .3, u_id));
  vec3 thunder = mix(face * mix(.80, .66, smoothstep(-.8, 1., y)), mix(u_shade, face, mix(.25, .90, u_dark)) * mix(.90, 1., u_dark) * mix(1., .88, smoothstep(-.9, 1., y)), pale * u_isLight) * (.80 + .40 * murk);
  c = mix(c, thunder, storm * .92);
  if (storm > 0.) {
    vec2 strike = storm * lightning(v_local / u_half.y, u_half.x / u_half.y, u_id, u_busy.y, 2.4);
    vec3 flash = mix(vec3(1., .985, .93), vec3(.90, .93, 1.), u_dark);
    // On dark cloud the words are white, so there it only glimmers.
    c = mix(c, flash, clamp(strike.x * mix(.15, .95, pale) + strike.y * mix(.20, .9, pale), 0., 1.));
  }
  float under = roundedBox(v_local - vec2(0., 2. + 3. * up), u_half, u_radii) - soft * .5;
  float thrown = softShadow(under, 3. + 6. * up) * mix(.17, .36, u_dark) * mix(.5, 1., up) * (1. - .7 * u_disabled);
  vec3 dim = u_shade * mix(.50, .12, u_dark);
  float whole = a;
  // Vapour: what is behind it shows, least through the thick of it.
  a *= mix(mix(.90, .72, pale * u_isLight), 1., smoothstep(-soft, -small * .9, d) * .6) * mix(1., .74, u_isWisp * (1. - hue)) + .10 * (fine - .5);
  a = clamp(a, 0., whole);
  if (u_glow > 0.) {
    // The thin edge lights up all round, and it shines on the haze outside.
    float glow = min(u_glow * (1. + .25 * u_hover - .35 * u_press), 1.6);
    float rim = smoothstep(-soft * 2.6, soft * .4, d);
    c = mix(c, u_shine, min(rim * .85 * glow, .95));
    c = mix(c, u_shine, .16 * glow * (.6 + .8 * fine));
    float halo = exp(-max(d, 0.) / 5.5) * .5 * glow * (1. - whole);
    a = max(a, whole * rim * min(glow, 1.));
    color = vec4(c * a + u_shine * halo + dim * thrown * (1. - whole) * (1. - halo), a + halo + thrown * (1. - whole) * (1. - halo)) * u_opacity;
    return;
  }
  color = vec4(c * a + dim * thrown * (1. - whole), a + thrown * (1. - whole)) * u_opacity;
}`;

/** A parting in the clouds with something in it: the sky, with a little haze before it. */
export const CLEARING = /* glsl */ `
${SHAPE_UNIFORMS}
${TRAIL}
${PUFF}
${HEAVENS}
${STARS}
uniform vec3 u_cloud, u_shade;
uniform float u_isAlone; // 1 where nothing draws stars in it later
out vec4 color;
void main() {
  vec2 p = v_scene;
  vec4 t = trail(p);
  float small = min(u_half.x, u_half.y);
  float f = clamp(small * .16, 5., 15.);
  vec2 drift = p - t.yz * 26.;
  float lump = valueNoise(drift * .0135 + u_id * 3.7 + u_time * .02), fine = puff(drift * .024 + u_time * .015);
  float d = roundedBox(v_local, u_half, u_radii) + f * .9 * (lump - .42) + f * 1.2 * loose(drift * .026 + u_time * .015);
  float a = smoothstep(.8 * f, -1.1 * f, d);
  vec3 c = heavens(p);
  c += u_dark * u_isAlone * vec3(.93, .97, 1.) * (stars(p, 17., .62, .50) * .6 + stars(p + 40., 58., .55, .82) * .8);
  // Wisps still cross it. A touch clears them.
  float haze = (mix(.30, .05, u_dark) + mix(.75, .42, u_dark) * smoothstep(.42, .78, puff(drift * vec2(.007, .013) + vec2(-u_time * .02, u_id)))) * (1. - .8 * t.x);
  c = mix(c, u_cloud, clamp(haze, 0., .75));
  // The cloud above hangs over it, and its lower lip is lit.
  float hung = exp(min(0., roundedBox(v_local - vec2(0., f * .8), u_half, u_radii)) / (f * .9));
  c = mix(c, u_shade * mix(.90, .45, u_dark), hung * .3);
  color = vec4(c, 1.) * a * u_opacity;
}`;

/** What is too slim to billow: a straight groove of sky, and the trail of cloud that fills it. */
export const SLIM = /* glsl */ `
${SHAPE_UNIFORMS}
${PUFF}
${HEAVENS}
uniform vec3 u_plain;
uniform float u_isFill;
out vec4 color;
void main() {
  float a = smoothstep(1., -1., roundedBox(v_local, u_half, u_radii)) * u_opacity;
  float y = v_local.y / u_half.y;
  if (u_isFill < .5) {
    vec3 c = mix(heavens(v_scene), u_plain, mix(.12, 0., u_dark));
    c *= 1. - mix(.09, .30, u_dark) * smoothstep(.5, -1., y);
    color = vec4(c, 1.) * a * mix(.88, .92, u_dark);
    return;
  }
  // Thick at its head, thinning out behind, with soft light going along it.
  float along = .5 + .5 * v_local.x / u_half.x;
  vec3 c = mix(u_color.rgb * mix(1., .84, u_dark), mix(u_color.rgb, vec3(1.), mix(.18, .5, u_dark)), smoothstep(.9, -.9, y));
  float light = max(puff(vec2(v_scene.x * .022 - u_time * .22, u_id * 3.)) - .5, 0.);
  c = mix(c, vec3(1.), light * mix(.22, .3, u_dark));
  color = vec4(c, 1.) * a * mix(.50, 1., smoothstep(0., .75, along));
}`;
