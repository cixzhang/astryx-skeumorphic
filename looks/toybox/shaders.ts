import {SHAPE_UNIFORMS} from 'astryx-skeuomorphic/scene';

/**
 * How far a point one unit up moves up the page. The camera looks down from
 * the reader's side, so the near wall of everything thick is in view.
 */
export const TILT = 0.62;

/** One big window up and to the left by day, a warm bedside lamp there by night. */
const LIGHT = /* glsl */ `
uniform float u_dark;
const float TILT = ${TILT};
const vec3 LAMP = vec3(-.40, -.53, .748);
const vec3 EYE = vec3(0., .527, .850);
/** Which way shade falls on a level surface, per unit of height. */
const vec2 FALL = vec2(.30, .42);

/** Light arriving at a face, where level ground gets exactly one. */
vec3 arriving(vec3 n, vec3 through, vec3 bounce) {
  // Light creeps round into the plastic, and comes out in its own colour.
  vec3 wrap = .10 + .75 * through;
  vec3 lamp = max((dot(n, LAMP) + wrap) / (1. + wrap), 0.);
  vec3 level = (LAMP.z + wrap) / (1. + wrap);
  vec3 warm = mix(vec3(1.02, 1., .97), vec3(1.10, .98, .80), u_dark);
  vec3 sky = mix(bounce, vec3(1.), .5 + .5 * n.z);
  float key = mix(.58, .72, u_dark);
  return (lamp * warm * key + sky * (1. - key)) / (level * warm * key + (1. - key));
}
/** What satin plastic mirrors: a pale ceiling, and one window spread wide by the grain. */
vec3 mirrored(vec3 n) {
  vec3 r = reflect(-EYE, n);
  const vec3 TOWARD = vec3(-.30, -.36, .883); // a face tilted this way shows the window
  float window = exp((dot(n, TOWARD) - 1.) * 15.);
  vec3 room = mix(vec3(.34, .31, .28), vec3(.85, .88, .92), smoothstep(-.3, 1., r.z));
  return room * mix(1., .16, u_dark) + window * mix(vec3(4.4, 4.3, 4.1), vec3(1.9, 1.5, 1.), u_dark);
}
/** Satin moulded plastic, in linear light. A level face keeps its own colour. */
vec3 plastic(vec3 albedo, vec3 n, vec3 bounce, float occlusion, float gloss) {
  // Shade inside a solid colour is deeper colour, not grey.
  vec3 c = albedo * arriving(n, albedo, bounce) * pow(vec3(occlusion), 1.25 - .8 * sqrt(albedo));
  float glance = pow(1. - clamp(dot(n, EYE), 0., 1.), 4.);
  vec3 seen = max(mirrored(n) * (.045 + .30 * glance) - mirrored(vec3(0., 0., 1.)) * .045, 0.);
  return c + seen * gloss * mix(1., occlusion, .7);
}
float dither() { return (fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584)))) - .5) / 255.; }
/** Lays a flat colour over premultiplied paint. */
vec4 lay(vec4 under, vec3 ink, float alpha) { return vec4(ink, 1.) * alpha + under * (1. - alpha); }
/** Shade is never black: it is the surface's own dusk. */
vec3 dusk() { return mix(vec3(.23, .17, .19), vec3(.035, .03, .045), u_dark); }
`;
const UNIFORMS = SHAPE_UNIFORMS.replace(', u_dark;', ';');

/** A smooth play mat. Nothing on it but the daylight falling off across it. */
export const MAT = /* glsl */ `
uniform vec3 u_ground;
uniform vec2 u_scene;
in vec2 v_scene;
out vec4 color;
${LIGHT}
void main() {
  vec2 at = vec2(v_scene.x / max(u_scene.x, 1.), v_scene.y / 1100.);
  float far = length((at - vec2(.22, .05)) * vec2(1., .75));
  float light = mix(1.022 - .045 * smoothstep(0., 1.2, far), 1.12 - .26 * smoothstep(0., 1.1, far), u_dark);
  color = vec4(u_ground * light + dither(), 1.);
}`;

/**
 * Anything that stands up: a slab with rolled edges, found by walking along
 * the line of sight until it meets one. Its silhouette, near wall, edge light
 * and shade then all come from the one shape.
 */
export const BODY = /* glsl */ `
${UNIFORMS}
uniform float u_top;    // height of its face now
uniform float u_base;   // where its foot is, in pixels below the drawn box
uniform float u_round;  // radius of the rolled edge
uniform float u_crown;  // how domed the face is
uniform float u_dish;   // a finger dish pressed into the face, 0 to 1
uniform float u_sunk;   // it goes down into a socket, with this much room round it
uniform float u_shade;  // how much shade it throws
uniform float u_gloss;
uniform vec4 u_band;    // a second colour moulded round the edge
out vec4 color;
${LIGHT}
float outline(vec2 p) { return roundedBox(p, u_half, u_radii); }
vec2 profile(vec3 p) {
  return vec2(outline(p.xy) + u_round, p.z - u_top + u_round);
}
float body(vec2 w) { return min(max(w.x, w.y), 0.) + length(max(w, 0.)) - u_round; }

void main() {
  vec2 ground = v_local - vec2(0., u_base);     // where this pixel meets the surface
  vec2 face = ground + vec2(0., TILT * u_top);  // and where it meets the level of the face
  float flatIn = outline(face);
  // Most of a card is level, and a level face is its own colour.
  if (flatIn < -u_round * 1.5 - 1. && u_crown == 0.) {
    color = vec4(u_color.rgb * (1. + .025 * u_hover) + dither(), 1.) * u_color.a * u_opacity;
    return;
  }
  vec3 albedo = toLinear(u_color.rgb);
  vec4 under = vec4(0.);
  vec3 n = vec3(0., 0., 1.);
  float cover = 1.;
  float z = u_top;

  if (flatIn > -u_round - 1.) {
    const vec3 ALONG = vec3(0., -.527, -.850);
    vec3 p = vec3(face, u_top);
    float closest = 1e3;
    vec3 best = p;
    float d = 0.;
    for (int i = 0; i < 18; i++) {
      d = body(profile(p));
      if (d < closest) { closest = d; best = p; }
      if (d < .02) break;
      p += ALONG * d;
      if (p.z < (u_sunk > 0. ? -7. : 0.)) break;
    }
    cover = closest < .02 ? 1. : clamp(1. - closest * u_dpr, 0., 1.);
    vec2 w = profile(best);
    vec2 side = roundedBoxNormal(best.xy, u_half, u_radii);
    if (w.x > 0. && w.y > 0.) n = normalize(vec3(side * w.x, w.y));
    else if (w.x > w.y) n = vec3(side, 0.);
    z = best.z;
    // Below the surface it shows only through the mouth of its socket.
    if (u_sunk > 0. && z < 0.) cover *= smoothstep(.5, -.5, (outline(ground) - u_sunk) * u_dpr);

    if (cover < 1.) {
      float tall = max(u_top, .6);
      float d0 = outline(ground);
      float touching = softShadow(outline(ground - FALL * tall * .35) , 1.5 + tall * .22) * .26;
      float thrown = softShadow(outline(ground - FALL * tall * 1.15) + tall * .1, 2. + tall * 1.15) * .22;
      float close = exp(-max(d0, 0.) / 1.6) * .16;
      float shade = 1. - (1. - touching) * (1. - thrown) * (1. - close);
      shade = clamp(shade * u_shade * mix(1., 1.75, u_dark), 0., .9);
      // Its colour comes back off the surface beside it.
      float glow = exp(-max(d0, 0.) / (2. + tall * .55)) * .22 * u_shade;
      vec3 ink = mix(dusk(), u_color.rgb * mix(.80, .42, u_dark), clamp(glow * 1.7, 0., .5));
      under = vec4(ink, 1.) * shade;
    }
  }
  if (cover <= 0.) { color = under * u_opacity; return; }

  vec3 bounce = toLinear(u_parentColor.rgb) * .62;
  float level = smoothstep(.6, .98, n.z);
  vec2 at = face / u_half;
  // Moulded faces are never dead flat.
  vec2 dome = at * abs(at) * u_crown;
  if (u_dish > 0.) {
    float r = length(face) / min(u_half.x, u_half.y);
    float bowl = smoothstep(u_dish + .07, u_dish - .07, r);
    dome = mix(dome, -face / max(length(face), .1) * min(r / u_dish, 1.) * .42, bowl);
  }
  n = normalize(n + vec3(dome * level, 0.));

  // The near wall darkens toward its foot, where little light gets in.
  float foot = smoothstep(-2.5, 5.5, z);
  float occlusion = mix(.5, 1., mix(foot, 1., level));
  // Down in the socket, the near side of the mouth shades the face.
  float buried = u_sunk > 0. ? smoothstep(5.5, .5, u_top) : 0.;
  if (buried > 0.) {
    float mouth = softShadow(-(outline(ground - vec2(1.6, 3.4)) - u_sunk), 5.);
    occlusion *= 1. - buried * mouth * mix(.42, .5, u_dark) * (1. - u_disabled);
  }

  // Light passes through where it is thin: the rolled edge on the far side.
  float thin = smoothstep(-u_round * 1.5, 0., flatIn) * (1. - .55 * (1. - level) * foot);
  vec3 dir = vec3(roundedBoxNormal(face, u_half, u_radii), 0.);
  float across = .5 - .5 * dot(dir.xy, normalize(LAMP.xy));
  if (u_band.a > 0.) {
    float band = smoothstep(-u_round * .62 - .6 , -u_round * .62 + .6, flatIn) * u_band.a;
    albedo = mix(albedo, toLinear(u_band.rgb), band);
  }
  vec3 inner = pow(albedo, vec3(.72));
  vec3 c = plastic(albedo, n, bounce, occlusion, u_gloss * (1. - .5 * u_disabled));
  c += inner * thin * across * mix(.17, .13, u_dark) * u_gloss * foot;
  c *= 1. + .05 * u_hover;
  color = lay(under, toSrgb(clamp(c, 0., 1.)) + dither(), cover * u_color.a) * u_opacity;
}`;

/** The mouth a key goes down into: a narrow dark gap with a rolled lip. */
export const SOCKET = /* glsl */ `
${UNIFORMS}
uniform float u_base, u_sunk;
out vec4 color;
${LIGHT}
void main() {
  vec2 p = v_local - vec2(0., u_base);
  float d = roundedBox(p, u_half, u_radii) - u_sunk;
  vec2 dir = roundedBoxNormal(p, u_half, u_radii + 1.);
  float inside = smoothstep(.5, -.5, d * u_dpr);
  // The lip rolls over into the hole, so it is lit across from the window.
  float lip = exp(-max(d, 0.) / 1.5) * (1. - inside) * (1. - .5 * u_disabled);
  float facing = dot(-dir, normalize(LAMP.xy));
  vec4 paint = vec4(vec3(1.), 1.) * lip * max(facing, 0.) * mix(.75, .13, u_dark);
  paint = lay(paint, dusk(), lip * max(-facing, 0.) * mix(.20, .4, u_dark));
  vec3 deep = u_parentColor.rgb * mix(.62, .42, u_dark);
  deep = mix(deep, u_color.rgb * .55, .35);
  paint = lay(paint, deep, inside * mix(1., .4, u_disabled));
  color = paint * u_opacity;
}`;

/** A moulded recess: a tray for words, or a round-bottomed channel. */
export const RECESS = /* glsl */ `
${UNIFORMS}
uniform float u_wall;  // how far in the wall runs before the floor is level
uniform float u_steep;
out vec4 color;
${LIGHT}
void main() {
  float d = roundedBox(v_local, u_half, u_radii);
  vec3 albedo = toLinear(u_color.rgb);
  float inside = smoothstep(.5, -.5, d * u_dpr);
  if (d < -u_wall - 7.) { color = vec4(u_color.rgb + dither(), 1.) * u_color.a * u_opacity; return; }
  vec2 dir = roundedBoxNormal(v_local, u_half, u_radii);
  float t = clamp(1. + d / u_wall, 0., 1.);
  vec3 n = normalize(vec3(-dir * t * t * u_steep, 1.));
  // The wall on the window's side keeps the light off the floor below it.
  float deep = u_wall * u_steep;
  float hidden = softShadow(-roundedBox(v_local - vec2(.32, .62) * deep, u_half, u_radii), 1.2 + deep * .9);
  float occlusion = (1. - hidden * mix(.34, .5, u_dark)) * (1. - t * t * mix(.10, .2, u_dark));
  vec3 c = plastic(albedo, n, albedo, occlusion, .5);
  // Its rim rolls over, and catches the window along the near side.
  float facing = dot(-dir, normalize(LAMP.xy));
  float lip = exp(-max(d, 0.) / 1.3) * (1. - inside);
  vec4 paint = vec4(1.) * lip * max(facing, 0.) * mix(.8, .12, u_dark);
  paint = lay(paint, dusk(), lip * max(-facing, 0.) * mix(.13, .35, u_dark));
  color = lay(paint, toSrgb(clamp(c, 0., 1.)) + dither(), inside * u_color.a) * u_opacity;
}`;

/** A round bar lying in a channel. */
export const ROD = /* glsl */ `
${UNIFORMS}
out vec4 color;
${LIGHT}
void main() {
  float d = roundedBox(v_local, u_half, u_radii);
  float inside = smoothstep(.5, -.5, d * u_dpr);
  float shade = softShadow(roundedBox(v_local - vec2(.8, 1.5), u_half, u_radii), 2.6) * mix(.34, .6, u_dark);
  vec4 paint = vec4(mix(dusk(), u_color.rgb * .5, .35), 1.) * shade;
  if (inside > 0.) {
    float r = min(u_half.x, u_half.y);
    float s = clamp(1. + d / r, 0., 1.) * .93;
    vec3 n = vec3(roundedBoxNormal(v_local, u_half, u_radii) * s, sqrt(1. - s * s));
    vec3 albedo = toLinear(u_color.rgb);
    vec3 c = plastic(albedo, n, albedo * .7, 1. - .22 * s * s, .85);
    float low = max(-dot(n.xy, normalize(LAMP.xy)), 0.);
    c += pow(albedo, vec3(.72)) * low * low * mix(.16, .10, u_dark);
    paint = lay(paint, toSrgb(clamp(c, 0., 1.)), inside);
  }
  color = paint * u_opacity;
}`;
