/**
 * How far a point one unit up moves up the page. The camera looks down from
 * the reader's side, so the near side of everything is in view.
 */
export declare const TILT = 0.62;
/**
 * One tile of lightly trowelled stucco, baked once: which way it leans in red
 * and green, how high it stands in blue.
 */
export declare const STUCCO = "\nuniform vec2 u_size;\nout vec4 color;\n/** Value noise that repeats after `period` cells. */\nfloat tiled(vec2 p, vec2 period) {\n  vec2 i = floor(p), f = p - i;\n  f = f * f * f * (f * (f * 6. - 15.) + 10.);\n  vec2 a = mod(i, period), b = mod(i + 1., period);\n  return mix(mix(hash(a), hash(vec2(b.x, a.y)), f.x), mix(hash(vec2(a.x, b.y)), hash(b), f.x), f.y);\n}\nfloat height(vec2 uv) {\n  vec2 bend = vec2(tiled(uv * 6. + 3., vec2(6.)), tiled(uv * 6. + 11.3, vec2(6.))) - .5;\n  vec2 at = uv + bend * .10;\n  // The trowel presses the tops flat, and skips over the hollows.\n  float lay = tiled(at * vec2(16., 24.), vec2(16., 24.)) * .5 + tiled(at * vec2(36., 48.), vec2(36., 48.)) * .5;\n  float flatTops = smoothstep(.18, .78, lay);\n  float sand = tiled(uv * 128., vec2(128.)) * .6 + tiled(uv * 256., vec2(256.)) * .4;\n  return flatTops + sand * .16;\n}\nvoid main() {\n  vec2 uv = gl_FragCoord.xy / u_size;\n  vec2 e = vec2(1. / 512., 0.);\n  float h = height(uv);\n  color = vec4(.5 + .5 * (height(uv + e.xy) - h), .5 + .5 * (height(uv + e.yx) - h), h / 1.2, 1.);\n}";
/** Clean plaster in daylight, or by one lamp. The trowel is felt more than seen. */
export declare const WALL = "\nuniform vec3 u_ground;\nuniform sampler2D u_stucco;\nout vec4 color;\n\nuniform float u_dark;\nconst float TILT = 0.62;\nconst vec3 LAMP = vec3(-.40, -.53, .748);\nconst vec3 EYE = vec3(0., .527, .850);\n/** Which way shade falls on a level surface, per unit of height. */\nconst vec2 FALL = vec2(.30, .42);\n\n/** Light arriving at a face, where level ground gets exactly one. */\nvec3 arriving(vec3 n, vec3 through, vec3 bounce) {\n  // Crumb lets light creep round, and gives it back in its own colour.\n  vec3 wrap = .12 + .7 * through;\n  vec3 lamp = max((dot(n, LAMP) + wrap) / (1. + wrap), 0.);\n  vec3 level = (LAMP.z + wrap) / (1. + wrap);\n  vec3 warm = mix(vec3(1.02, 1., .97), vec3(1.12, .99, .84), u_dark);\n  vec3 cool = mix(vec3(1.), vec3(.93, .97, 1.04), u_dark);\n  vec3 sky = mix(bounce, cool, .5 + .5 * n.z);\n  float key = mix(.58, .70, u_dark);\n  return (lamp * warm * key + sky * (1. - key)) / (level * warm * key + cool * (1. - key));\n}\nfloat dither() { return (fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584)))) - .5) / 255.; }\n/** Lays a flat colour over premultiplied paint. */\nvec4 lay(vec4 under, vec3 ink, float alpha) { return vec4(ink, 1.) * alpha + under * (1. - alpha); }\n/** Shade is never quite black. */\nvec3 dusk() { return mix(vec3(.25, .21, .18), vec3(.03), u_dark); }\n/** How far away the window or the lamp is, across the page. */\nuniform vec2 u_scene;\nin vec2 v_scene;\nfloat fromLight() {\n  vec2 at = vec2(v_scene.x / max(u_scene.x, 1.), v_scene.y / 1100.);\n  return length((at - vec2(.18, .02)) * vec2(1., .75));\n}\n/** The soft gleam of egg wash, or none at all on flour. */\nfloat gleam(vec3 n, float tight) {\n  vec3 r = reflect(-EYE, n);\n  return exp((dot(r, normalize(vec3(-.42, -.62, .66))) - 1.) * tight);\n}\n\nvoid main() {\n  vec3 tile = textureLod(u_stucco, v_scene / 512., 0.).xyz;\n  vec2 lean = (tile.xy - .5) * 2.;\n  float relief = dot(lean, vec2(-.6, -.8)) * -mix(.026, .055, u_dark) + (tile.z - .75) * mix(.003, .012, u_dark);\n  float far = fromLight();\n  // It never gets darker than the page colour by day.\n  vec3 day = vec3(1. + .016 * smoothstep(1.1, 0., far));\n  vec3 night = mix(vec3(1.16, 1.12, 1.06), vec3(.98), smoothstep(0., 1., far));\n  color = vec4(u_ground * mix(day, night, u_dark) * (1. + relief) + dither(), 1.);\n}";
/**
 * A bun. Browned on top, where the heat reached it first, and pale down the
 * sides, where it touched the next one.
 */
export declare const BUN: string;
/** A painted counter top. Biscuits, icing and labels too. */
export declare const BOARD: string;
/** A hollow pressed into the counter, with smooth sides. */
export declare const BASKET: string;
/** A roll of dough lying in a trough, baked more the further along it goes. */
export declare const ROLL: string;
/**
 * An oven door: embers behind thick glass in an iron frame. The heat comes up
 * under a pointer, and again when the door is pushed.
 */
export declare const OVEN: string;
/**
 * A slice of toast: a flat crumb inside a baked crust, browned where the bars
 * were nearest. \`u_scorch\` browns the middle too, for words burnt into it.
 */
export declare const SLICE: string;
/**
 * A mooncake, turned out of its mould: fluted sides, a rim, and a field that
 * holds a tick, a dimple or a number.
 */
export declare const MOONCAKE: string;
