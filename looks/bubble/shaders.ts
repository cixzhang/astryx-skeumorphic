import {SHAPE_UNIFORMS} from 'astryx-skeuomorphic/scene';
import {RIPPLE_SPEED} from './float.js';
import {LONGEST_PATH} from './interference.js';
import {LETTERS} from './letters.js';
import {SMOKE} from './smoke.js';

/**
 * One window lights everything, up and to the left. The page is a shallow
 * pool seen from straight above.
 */
const LIGHT = /* glsl */ `
const vec2 LAMP = vec2(-.6, -.8); // toward the window, on the page
`;

const RIPPLE = /* glsl */ `
uniform vec4 u_taps[4]; // x, y, age, strength

/** Which way the water leans at p, from the rings of recent presses. */
vec2 ripple(vec2 p) {
  vec2 lean = vec2(0.);
  for (int i = 0; i < 4; i++) {
    vec4 tap = u_taps[i];
    if (tap.w <= 0.) continue;
    vec2 to = p - tap.xy;
    float far = length(to);
    float ring = far - tap.z * ${RIPPLE_SPEED.toFixed(1)};
    float packet = exp(-ring * ring / 1100.) * exp(-tap.z * 1.5) * smoothstep(0., 24., far);
    lean += to / max(far, 1.) * sin(ring * .23) * packet * tap.w;
  }
  return lean;
}
`;

/** The skin drains: thin at the top, thick below, with slow curls in it. */
const SKIN = /* glsl */ `
/** The curls alone, from -.5 to .5. */
float curls(vec2 q) {
  float t = u_time * .05;
  vec2 curl = vec2(valueNoise(q + vec2(t, -t * 1.7)), valueNoise(q + vec2(5.2 - t, t * 1.3)));
  return valueNoise(q * .8 + curl * 1.6 + vec2(0., -t * 2.)) - .5;
}
float skin(float curl, float down) { return 340. + down * 150. + curl * 190.; }
`;

/** What a bubble sees and how its skin colours it. */
const FILM = /* glsl */ `
uniform sampler2D u_film;

/** Newton's colours for a skin this thick (nm), seen at this angle. */
vec3 interference(float thickness, float cosine) {
  float inside = sqrt(1. - (1. - cosine * cosine) / 1.77); // refracted, n = 1.33
  return textureLod(u_film, vec2(2.66 * thickness * inside / ${LONGEST_PATH.toFixed(1)}, .5), 0.).rgb * 2.;
}

/** The room in a mirror facing n: a pale ceiling, and one window. */
vec3 room(vec3 n, float size, float soft) {
  vec2 seen = n.xy / max(n.z, .05);
  vec2 q = (seen - vec2(-.52, -.68)) / (size * 1.25);
  q = mat2(.94, .34, -.34, .94) * q;
  vec2 pane = abs(q) - vec2(.2, .25);
  // A small bubble shows it as a glint; a large one shows the panes.
  float blur = mix(.02, .20, soft);
  float window = smoothstep(blur + .06, -blur, max(pane.x, pane.y) + soft * .5 * dot(q, q));
  window *= 1. - .45 * (1. - soft) * smoothstep(.035, .0, abs(q.x));
  float sky = .5 + .5 * dot(n.xy, LAMP);
  // The walls are dimmer than the ceiling. On a pale page they are what gives
  // the rim its colour, as a bubble on paper is darker than the paper.
  vec3 ceiling = mix(vec3(.20, .25, .28), vec3(.98, 1.02, 1.05), smoothstep(.15, .95, sky)) * mix(1., .42, u_dark);
  return ceiling + window * mix(vec3(9., 9.2, 9.4), vec3(5.4, 6., 6.6), u_dark);
}
`;

/** Hides the steps between 256 shades. Cheap, as every pixel pays for it. */
const DITHER = `(fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584)))) - .5) / 255.`;

/**
 * The pool: muted colour, a slow and very faint net of light, and ripples.
 * It also works out once what every card needs: the lean of the water and the
 * curls in the film.
 */
export const WATER = /* glsl */ `
uniform vec3 u_ground;
uniform float u_time, u_dark;
in vec2 v_scene;
layout(location = 0) out vec4 color;
layout(location = 1) out vec4 motion;
${LIGHT}
${RIPPLE}
${SKIN}
float net(vec2 p, float t) {
  // Two folded wave fronts meet in the bright threads of light on a pool floor.
  vec2 q = p + 1.6 * vec2(valueNoise(p * .7 + t), valueNoise(p * .7 + 9. - t));
  float a = abs(valueNoise(q + vec2(t, 0.)) - .5);
  float b = abs(valueNoise(q * 1.3 + vec2(3., -t)) - .5);
  return exp(-6. * a) * .6 + exp(-6. * b) * .4;
}
void main() {
  vec2 lean = ripple(v_scene);
  float t = u_time * .09;
  float thread = net((v_scene + lean * 26.) / 150., t);
  float broad = valueNoise(v_scene / 620. + t * .2) - .5;
  float light = (thread - .32) * mix(.044, .032, u_dark) + broad * mix(.05, .03, u_dark);
  light -= dot(lean, LAMP) * mix(.058, .08, u_dark);
  vec3 c = u_ground * (1. + light * mix(1., 2.4, u_dark));
  color = vec4(c, 1.);
  motion = vec4(lean * .25 + .5, curls(v_scene / 210.) + .5, 1.);
}`;

/** Lays the pool on the page. It is drawn small, as nothing in it is sharp. */
export const LAY = /* glsl */ `
uniform sampler2D u_water;
uniform vec4 u_view;
in vec2 v_scene;
out vec4 color;
void main() {
  vec2 at = (v_scene - u_view.xy) / u_view.zw;
  color = vec4(textureLod(u_water, vec2(at.x, 1. - at.y), 0.).rgb + ${DITHER}, 1.);
}`;

/** The film of a card, seen where it slopes by s toward `rim`. */
const LEVEL = /* glsl */ `
uniform sampler2D u_water, u_motion;
uniform float u_dyed; // coloured right through, as an error is
uniform vec4 u_view;
${SMOKE}
vec3 level(vec2 rim, float s, out vec3 hue) {
  vec2 at = (v_scene - u_view.xy) / u_view.zw;
  vec3 motion = textureLod(u_motion, vec2(at.x, 1. - at.y), 0.).xyz;
  vec2 lean = (motion.xy - .5) * 4.;
  vec2 slope = rim * s + lean * .16;
  vec3 n = normalize(vec3(slope, sqrt(max(1. - s * s, .02))));

  at = (v_scene - slope * 16. - u_view.xy) / u_view.zw;
  // Squares stand in for the sRGB curve here, which costs far more.
  vec3 back = textureLod(u_water, vec2(at.x, 1. - at.y), 0.).rgb;
  back *= back;
  // Clearer where it curves away, so the edge reads as film and not as paper.
  vec3 c = mix(back, u_color.rgb * u_color.rgb, u_color.a * (1. - .5 * s * s * (1. - u_dyed)));
  // The smoke hangs inside, behind the film. Ripples and the rim bend it.
  if (u_smoke.a > 0.) c = smoke(c, v_scene - slope * 10. + lean * 7.);
  c *= 1. - dot(lean, LAMP) * .10;

  float thick = skin(motion.z - .5 + .25 * sin(u_id * 2.4), v_local.y / max(u_half.y, 1.));
  hue = interference(thick, n.z);
  float mirror = .022 + (s > 0. ? .5 * pow(1. - n.z, 1.7) : 0.);
  mirror *= (1. + .5 * u_hover) * (1. - .6 * u_dyed);
  vec3 seen = hue * room(n, .001, 0.); // too flat to hold the window
  return mix(c, seen * mix(.92, .8, u_dark), mirror * mix(.62, .5, u_dark));
}
`;

/** A card's level middle. Nothing in it is sharp, so it is drawn small. */
export const MIDDLE = /* glsl */ `
${SHAPE_UNIFORMS}
out vec4 color;
${LIGHT}
${FILM}
${SKIN}
${LEVEL}
void main() {
  vec3 hue;
  color = vec4(sqrt(clamp(level(vec2(0.), 0., hue), 0., 1.)), 1.);
}`;

/** The rolled, wet edge of a card, and what it does to the water beside it. */
export const SHEET = /* glsl */ `
${SHAPE_UNIFORMS}
uniform vec3 u_accent;
out vec4 color;
${LIGHT}
${FILM}
${SKIN}
${LEVEL}
void main() {
  float d = roundedBox(v_local, u_half, u_radii);
  float cover = smoothstep(.5, -.5, d * u_dpr);
  vec4 outside = vec4(0.);
  if (cover < 1.) {
    // On the water around it: a thin shade, and the light its edge gathers.
    // By day it floats low, so the shade is thin and close, and has no glare in it.
    vec2 away = -LAMP * (mix(3.2, 8., u_dark) - mix(1.8, 5., u_dark) * u_press);
    float under = roundedBox(v_local - away, u_half - mix(1., 3., u_dark), u_radii);
    float shade = softShadow(under, mix(7., 19., u_dark)) * mix(.17, .36, u_dark);
    float gather = exp(-pow((under + 1.) / 6., 2.)) * smoothstep(-.2, .9, dot(roundedBoxNormal(v_local - away, u_half, u_radii), -LAMP));
    outside = vec4(mix(vec3(.15, .20, .23), vec3(.0, .01, .015), u_dark) * shade, shade);
    outside += vec4(vec3(1., 1., .97) * gather * .05 * u_dark, 0.);
    if (cover <= 0.) { color = outside * u_opacity; return; }
  }

  float s = clamp(1. + d / min(24., min(u_half.x, u_half.y)), 0., 1.);
  s = s * s;
  vec2 rim = roundedBoxNormal(v_local, u_half, u_radii);
  vec3 hue;
  vec3 c = level(rim, s, hue);
  // The wet edge: lit where it faces the window, and again across from it.
  float facing = dot(rim, LAMP);
  float edge = exp(-pow((d + 1.6) / 1.1, 2.));
  c += edge * (.55 * pow(max(facing, 0.), 2.) + .3 * pow(max(-facing, 0.), 3.)) * mix(1., .4, u_dark) * mix(vec3(1.), hue, .4);
  // Chosen: the accent pools round the inside of the rim.
  c = mix(c, u_accent * u_accent, u_on * (pow(smoothstep(-12., 0., d), 2.5) * mix(.5, .34, u_dark) + exp(-pow((d + 1.4) / 1.1, 2.)) * mix(.45, .3, u_dark)));
  vec3 film = sqrt(clamp(c, 0., 1.));
  color = mix(outside, vec4(film + ${DITHER}, 1.), cover) * u_opacity;
}`;

/** A field or a groove: a dimple the water has been pressed into. */
export const WELL = /* glsl */ `
${SHAPE_UNIFORMS}
uniform float u_wall; // how far the slope runs in from the edge
out vec4 color;
${LIGHT}
void main() {
  float d = roundedBox(v_local, u_half, u_radii);
  float cover = smoothstep(.5, -.5, d * u_dpr);
  vec2 n = roundedBoxNormal(v_local, u_half, u_radii);
  float facing = dot(n, LAMP);
  float wall = min(u_wall, min(u_half.x, u_half.y));
  float s = 1. - clamp(-d / wall, 0., 1.);
  s = s * s * (3. - 2. * s);

  // The surface bends down into it, so the lip outside catches light too.
  float lip = exp(-max(d, 0.) / 2.6) * (1. - cover);
  vec4 outside = vec4(vec3(1.) * lip * max(-facing, 0.) * mix(.05, .09, u_dark), lip * max(facing, 0.) * mix(.10, .22, u_dark));

  // Inside, the wall toward the window is in shade and the far one is lit.
  float shade = s * max(facing, 0.) * mix(.22, .42, u_dark);
  float lit = s * max(-facing, 0.) * mix(.38, .09, u_dark);
  // A dimple is a weak lens: it spreads light thin in the middle.
  float floorLight = (v_local.y / max(u_half.y, 1.)) * mix(.05, .02, u_dark) * (1. - s);
  vec3 c = u_color.rgb;
  c = mix(c, vec3(.14, .18, .20) * mix(1., .1, u_dark), shade);
  c = mix(c, vec3(1.), clamp(lit + max(floorLight, 0.), 0., 1.));
  float alpha = u_color.a * mix(.80, .92, u_dark) * u_opacity * cover;
  color = vec4((c + ${DITHER}) * alpha, alpha) + outside * u_opacity;
}`;

/** Tinted liquid lying in a groove, clear enough to see the groove through. */
export const LIQUID = /* glsl */ `
${SHAPE_UNIFORMS}
uniform float u_froth; // 1 for a tube filling with small bubbles
out vec4 color;
${LIGHT}
${SKIN}
${FILM}
void main() {
  float d = roundedBox(v_local, u_half, u_radii);
  float cover = smoothstep(.5, -.5, d * u_dpr);
  float across = v_local.y / u_half.y;
  float depth = sqrt(max(1. - across * across, 0.));
  vec3 dye = toLinear(u_color.rgb);
  dye = mix(dye, vec3(.32, .36, .38), .22 * (1. - u_dark)); // thin, so paler by day
  // A round column of liquid gathers the window along its lower side.
  float focus = smoothstep(-.35, .7, across) * smoothstep(1.2, .75, across);
  vec3 c = mix(dye * .9, dye * mix(1.7, 2.3, u_dark) + vec3(.05, .06, .065), focus);
  float body = mix(.42, .78, depth) - focus * .12;

  // The same skin as a bubble's: coloured where it curves away.
  float s = clamp(1. + d / u_half.y, 0., 1.);
  float cosine = sqrt(max(1. - s * s, .002));
  vec3 hue = interference(skin(sin(v_scene.x / 70. + u_id + u_time * .15) * .3, across), cosine);
  float mirror = pow(1. - cosine, 2.) * .75;
  vec2 dir = roundedBoxNormal(v_local, u_half, u_radii);
  vec3 seen = hue * (.35 + .55 * max(dot(dir, LAMP), 0.)) * mix(1., .7, u_dark);
  // One long soft gleam on top, broken only by the ends.
  float gleam = exp(-pow((across + .45) / .17, 2.)) * smoothstep(1.5, 6., u_half.x - abs(v_local.x)) * mix(.42, .30, u_dark);

  float alpha = clamp(mix(body, .9, mirror) + gleam * .4, 0., 1.);
  c = mix(c, seen, mirror) + gleam;
  if (u_froth > .5) {
    // Thinner between them, so that each one stands clear.
    alpha *= mix(1.05, .82, u_dark);
    float pitch = u_half.y * 1.36, from = v_local.x + u_half.x;
    vec2 best = vec2(9.);
    float size = 1.;
    for (int k = -1; k <= 1; k++) for (int small = 0; small < 2; small++) {
      float i = floor(from / pitch) + float(k);
      float seed = hash(vec2(i + 3., u_id + float(small) * 17.)), other = hash(vec2(i * 1.7 + 9., u_id));
      float r = u_half.y * (small == 0 ? mix(.56, .82, seed) : mix(.18, .32, seed));
      vec2 at = small == 0 ? vec2((i + .5) * pitch, (other - .5) * (u_half.y - r) * 1.5)
        : vec2((i + 1.) * pitch, (seed > .5 ? 1. : -1.) * u_half.y * .58);
      // Those at the end have just come in.
      if (at.x + r > 2. * u_half.x) continue;
      vec2 to = (vec2(from, v_local.y) - at) / r;
      if (length(to) < length(best)) { best = to; size = r; }
    }
    float r = length(best);
    float inBubble = smoothstep(1., 1. - 1.1 / size, r);
    float z = sqrt(max(1. - r * r, 0.));
    float rim = pow(1. - z, 1.8);
    vec3 film = interference(skin(sin(v_scene.x * .21 + u_id) * .4, best.y), max(z, .12));
    vec3 air = mix(mix(dye * 1.15 + .02, dye * 1.5 + .16, u_dark), film * mix(.95, .8, u_dark), rim * .8);
    float glint = smoothstep(.34, .12, length(best - vec2(-.38, -.42))) + .5 * smoothstep(.26, .08, length(best - vec2(.42, .46)));
    air += glint * mix(.95, .8, u_dark);
    c = mix(c, air, inBubble);
    alpha = mix(alpha, clamp(mix(.6, .34, u_dark) + .6 * rim + glint, 0., 1.), inBubble);
  }
  alpha *= cover * u_opacity;
  color = vec4(toSrgb(clamp(c, 0., 1.)) * alpha, alpha);
}`;

/** A bubble: a button, a knob, or one that has come loose. */
export const BUBBLE = /* glsl */ `
${SHAPE_UNIFORMS}
uniform sampler2D u_back; // everything drawn so far
uniform vec4 u_view;
uniform vec4 u_dye;       // liquid inside: its colour and how much
uniform float u_wobble;
uniform float u_lone;     // a loose bubble, which must stay faint
uniform float u_lens;     // a drop and not a film: it turns the page over
uniform float u_prose;    // holds sentences, so its film keeps to the edge
uniform vec3 u_ground;
uniform bool u_hasWords;
out vec4 color;
${LIGHT}
${LETTERS}
${SMOKE}
${SKIN}
${FILM}
vec3 behind(vec2 p) {
  vec2 at = (p - u_view.xy) / u_view.zw;
  return textureLod(u_back, vec2(at.x, 1. - at.y), 0.).rgb;
}
/**
 * The page through the bubble. The middle is clear. Toward the rim it is seen
 * from further and further in, until it turns back on itself, and blue is bent
 * more than red.
 */
vec3 through(vec2 dir, float s, float size) {
  if (u_dark > .5) return toLinear(behind(v_scene - dir * pow(s, 3.) * size * .55));
  float bend = smoothstep(.42, 1., s);
  if (bend <= 0.) return toLinear(behind(v_scene));
  bend *= bend;
  vec3 reach = bend * size * vec3(1.05, 1.2, 1.35);
  vec3 c = vec3(behind(v_scene - dir * reach.r).r, behind(v_scene - dir * reach.g).g, behind(v_scene - dir * reach.b).b);
  // Loose on open water, it gathers the threads of light into plain sight.
  c *= pow(c / u_ground, vec3(9. * bend * u_lone));
  // The light it has gathered itself lies round it on the page. Each colour
  // folds at its own depth, which leaves a pale band with a fringe either side.
  vec3 depth = 1. - s + reach / size;
  vec3 band = exp(-pow((depth - .62) / .12, vec3(2.)));
  // A loose one shows it by colour alone, or it would read as a ring of card.
  c *= 1. + mix(vec3(-.16 * bend) + .20 * band * smoothstep(0., .3, bend), (band - dot(band, vec3(.333))) * .75 * bend, u_lone);
  return toLinear(clamp(c, 0., 1.));
}
/**
 * The page through a drop. Rays cross inside it, so it is seen the other way
 * round, a little small in the middle and gathered in from far off at the rim.
 */
vec3 lens(vec2 p, float s, float size) {
  vec2 center = v_scene - v_local;
  float s2 = s * s;
  float reach = .8 + .55 * s2 + .75 * s2 * s2 * s2;
  vec3 split = reach * (1. + vec3(-.09, 0., .09) * (.35 + s2));
  vec3 c = vec3(behind(center - p * split.r).r, behind(center - p * split.g).g, behind(center - p * split.b).b);
  // It gathers light in the middle and loses it over the edge.
  return toLinear(c) * mix(1.06, .80, smoothstep(.45, 1., s));
}
void main() {
  float size = min(u_half.x, u_half.y);
  // Let go, it swings between long and round before it settles.
  vec2 stretch = 1. + vec2(-1., 1.) * u_wobble * min(2.2 / size, .07);
  vec2 p = v_local * stretch;
  float d = roundedBox(p, u_half, u_radii);
  float cover = smoothstep(.6, -.6, d * u_dpr);

  // Light through a bubble gathers beyond it, inside a thin ring of shade.
  vec2 away = -LAMP * size * mix(mix(.17, .32, u_dark), mix(.08, .14, u_dark), u_press);
  float under = roundedBox(p - away, u_half * .96, u_radii);
  float ringShade = softShadow(under, size * mix(.30, .5, u_dark)) * mix(.20, .36, u_dark);
  vec2 lit = roundedBoxNormal(p - away * .4, u_half, u_radii);
  float caustic = exp(-pow((under + size * .16) / (size * .26), 2.)) * smoothstep(.1, 1., dot(lit, -LAMP));
  vec3 glow = mix(vec3(1.), u_dye.rgb * 1.5, u_dye.a * .8);
  float strength = (1. - .6 * u_disabled) * (1. - .75 * u_lone);
  vec4 outside = vec4(mix(vec3(.14, .19, .22), vec3(0., .01, .015), u_dark) * ringShade, ringShade) * strength;
  outside += vec4(glow * caustic * mix(.05, .08, u_dark) * strength, 0.);

  if (cover < .002) { color = outside * u_opacity; return; }

  float t = clamp(-d / size, 0., 1.);
  float s = 1. - t;
  // Joined bubbles share a flat wall, but no skin turns a sharp corner.
  vec2 dir = roundedBoxNormal(p, u_half, max(u_radii, vec4(size * .6)));
  vec3 n = vec3(dir * s, sqrt(max(1. - s * s, .0)));
  float cosine = max(n.z, .04);

  vec3 c = u_lens > .5 ? lens(p, s, size) : through(dir, s, size);
  // The far wall of the bubble shows the light it gathered, low and right.
  float crescent = pow(max(dot(n.xy, -LAMP), 0.), 3.) * smoothstep(1., .72, s);
  c += crescent * mix(.30, .09, u_dark) * strength * (1. - u_dye.a);

  if (u_dye.a > 0.) {
    vec3 dye = toLinear(u_dye.rgb);
    // Thickest through the middle, so clear at the rim; brighter low and right,
    // where the light that came in at the window lands.
    float depth = smoothstep(.12, .72, sqrt(1. - s * s));
    float landed = dot(n.xy, -LAMP);
    vec3 deep = dye * (1. + .30 * landed) + dye * crescent * 2.6 + vec3(.06, .07, .075) * crescent;
    // Little of a pale page may show through, or white words on it fade.
    deep = mix(deep * mix(.86, 1., u_dark), c * (dye * 1.6 + .1), mix(.08, .22, u_dark));
    float held = u_dye.a * mix(.30, .98, depth);
    if (u_smoke.a > 0.) {
      // Smoke, not liquid: it thins between the wisps, which catch the light.
      vec3 f = fume(v_scene - dir * pow(s, 3.) * size * .4);
      float wisps = mix(.62, 1.5, f.y) * (.45 + 1.1 * f.x + .5 * f.z);
      // By day white words lie on a pale page, so it stays dense and dark, and
      // the wisps show as paler folds. What you said is pale, and so is thinner.
      float isPale = step(.5, u_dye.g);
      deep *= mix(1., mix(mix(.42 + .95 * f.x * f.x * mix(.8, 1.15, f.y), mix(.92, 1.06, f.y), isPale), wisps, u_dark), u_smoke.a);
      held *= mix(1., mix(mix(1.02, .15 + 1.15 * f.x, isPale), .35 + .75 * f.x, u_dark), u_smoke.a);
    }
    c = mix(c, deep, min(held, 1.));
  }

  float thick = skin(curls(p / max(size, 14.) * .42 + u_id * 7.13), p.y / u_half.y) + u_wobble * 90. - u_press * 60.;
  vec3 hue = interference(thick, cosine);
  float glancing = pow(1. - cosine, 1.9);
  float mirror = (.03 + .85 * glancing) * (1. - .55 * u_disabled) * (1. - .15 * u_dye.a);
  float big = smoothstep(7., 20., size);
  // Front of the bubble, then its far wall, which mirrors the room reversed.
  vec3 front = room(n, mix(1., .001, u_prose), 1. - big);
  vec3 rear = room(vec3(-n.xy, n.z), mix(.62, .001, u_prose), 1. - .7 * big);
  vec3 seen = hue * (front * .62 + rear * .38);
  float veil = mix(1., .55, max(u_lone * mix(.35, 1., u_dark), u_prose));
  c = c * (1. - mirror * mix(.85, .55, u_dark) * veil) + min(seen, vec3(12.)) * mirror * mix(.60, .75, u_dark) * veil;
  // The very edge, where the skin is seen side on.
  float rim = exp(-pow((d + .9) / .8, 2.));
  float facing = dot(dir, LAMP);
  c += rim * hue * (.10 + .30 * pow(max(facing, 0.), 2.) + .22 * pow(max(-facing, 0.), 2.)) * mix(1., .45, u_dark) * veil * (1. - .6 * u_disabled);
  c = mix(c, c * 1.06 + .012, u_hover);

  vec3 shown = toSrgb(clamp(c, 0., 1.)) + ${DITHER};
  if (u_hasWords) shown = letters(shown, dir, s, size);
  color = mix(outside, vec4(shown, 1.), cover) * u_opacity;
}`;
